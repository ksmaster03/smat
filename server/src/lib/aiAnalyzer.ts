import Anthropic from '@anthropic-ai/sdk';
import { env } from '../env.js';
import { pool } from '../db/pool.js';
import pino from 'pino';

const log = pino({ level: 'debug', name: 'aiAnalyzer' });

export interface ExtractedItem {
  description: string;
  quantity: number;
  unitPrice: number;
  masterPartId?: string;
  aiExtracted: boolean;
}

export interface AnalysisResult {
  items: ExtractedItem[];
  confidence: number; // 0-100
  rawText: string;
  warnings: string[];
}

// Mock response when ANTHROPIC_API_KEY is not configured
const MOCK_RESULT: AnalysisResult = {
  items: [
    { description: 'ตรวจสภาพรถยนต์',    quantity: 1, unitPrice: 500,  aiExtracted: true },
    { description: 'เปลี่ยนน้ำมันเครื่อง', quantity: 1, unitPrice: 1200, aiExtracted: true },
  ],
  confidence: 0,
  rawText: 'Mock response — ANTHROPIC_API_KEY not set',
  warnings: [],
};

interface RawClaudeItem {
  description: string;
  quantity:    number;
  unitPrice:   number;
}

interface RawClaudeResponse {
  items:      RawClaudeItem[];
  confidence: number;
  rawText:    string;
}

export async function analyzeQuotationDocument(
  base64Data: string,
  mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' | 'application/pdf'
): Promise<AnalysisResult> {
  // ---- No API key → return mock data ----------------------------------------
  if (!env.ANTHROPIC_API_KEY) {
    log.warn('ANTHROPIC_API_KEY not set — returning mock data');
    return MOCK_RESULT;
  }

  log.info({ mediaType, base64Len: base64Data.length }, '[AI] Starting analysis');
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  const prompt = `You are analyzing a Thai auto service quotation document. Extract all line items.
Return JSON only (no markdown, no explanation, no code fences):
{
  "items": [{"description": "...", "quantity": 1, "unitPrice": 1000}],
  "confidence": 85,
  "rawText": "summary only"
}
Rules:
- description: Thai or English part/service name
- quantity: number (default 1 if unclear)
- unitPrice: number in THB (no commas, no currency symbol)
- confidence: 0-100 (how confident you are in the extraction)
- rawText: brief 1-line summary of the document (NOT full text, keep short)
- Return ONLY valid JSON, nothing else`;

  let rawContent = '';
  try {
    // Build the message content depending on whether this is a PDF or image
    type MessageContent =
      | { type: 'text'; text: string }
      | {
          type: 'image';
          source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; data: string };
        }
      | {
          type: 'document';
          source: { type: 'base64'; media_type: 'application/pdf'; data: string };
        };

    const content: MessageContent[] = [];

    if (mediaType === 'application/pdf') {
      content.push({
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: base64Data },
      });
    } else {
      const imageMediaType = mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
      content.push({
        type: 'image',
        source: { type: 'base64', media_type: imageMediaType, data: base64Data },
      });
    }

    content.push({ type: 'text', text: prompt });

    log.info({ model: 'claude-sonnet-4-6', contentBlocks: content.length }, '[AI] Calling Claude API');
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      messages: [{ role: 'user', content }],
    });

    log.info({ stopReason: response.stop_reason, blocks: response.content.length }, '[AI] Claude API responded');
    const textBlock = response.content.find((b) => b.type === 'text');
    rawContent = textBlock && textBlock.type === 'text' ? textBlock.text : '';
    log.debug({ rawContent: rawContent.slice(0, 300) }, '[AI] Raw response preview');
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    log.error({ err: errMsg }, '[AI] Claude API call failed');
    return {
      items: [],
      confidence: 0,
      rawText: '',
      warnings: [`Claude API error: ${errMsg}`],
    };
  }

  // ---- Parse Claude's JSON response ----------------------------------------
  let parsed: RawClaudeResponse;
  try {
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? jsonMatch[0] : rawContent.trim();
    log.debug({ jsonStr: jsonStr.slice(0, 300) }, '[AI] Attempting JSON parse');
    parsed = JSON.parse(jsonStr) as RawClaudeResponse;
    log.info({ itemCount: parsed.items?.length, confidence: parsed.confidence }, '[AI] JSON parsed OK');
  } catch (parseErr) {
    const parseMsg = parseErr instanceof Error ? parseErr.message : String(parseErr);
    log.error({ parseMsg, rawContent: rawContent.slice(0, 500) }, '[AI] JSON parse failed');
    return {
      items: [],
      confidence: 0,
      rawText: rawContent,
      warnings: [`JSON parse error: ${parseMsg} | Raw: ${rawContent.slice(0, 200)}`],
    };
  }

  const warnings: string[] = [];
  const enrichedItems: ExtractedItem[] = [];

  // ---- Cross-reference with master_parts -----------------------------------
  for (const raw of parsed.items ?? []) {
    const item: ExtractedItem = {
      description: String(raw.description ?? '').trim(),
      quantity:    Number(raw.quantity)  || 1,
      unitPrice:   Number(raw.unitPrice) || 0,
      aiExtracted: true,
    };

    if (item.description) {
      // Use first meaningful keyword (skip common Thai particles)
      const keyword = item.description.split(/[\s/,]+/)[0] ?? item.description;

      try {
        const { rows } = await pool.query<{
          id: string;
          name_th: string;
          price_max: string;
        }>(
          `SELECT id, name_th, price_max
           FROM master_parts
           WHERE name_th ILIKE $1
              OR name_en ILIKE $1
           LIMIT 1`,
          [`%${keyword}%`]
        );

        if (rows.length > 0) {
          item.masterPartId = rows[0].id;
          const priceMax = parseFloat(rows[0].price_max);
          if (priceMax > 0 && item.unitPrice > priceMax) {
            warnings.push(
              `"${item.description}" ราคา ฿${item.unitPrice.toLocaleString()} เกินราคามาตรฐาน ฿${priceMax.toLocaleString()}`
            );
          }
        }
      } catch (dbErr) {
        console.error('[aiAnalyzer] master_parts query error:', dbErr);
      }
    }

    enrichedItems.push(item);
  }

  return {
    items:      enrichedItems,
    confidence: Math.min(100, Math.max(0, Number(parsed.confidence) || 0)),
    rawText:    parsed.rawText ?? rawContent,
    warnings,
  };
}
