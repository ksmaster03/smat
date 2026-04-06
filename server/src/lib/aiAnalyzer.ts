import Anthropic from '@anthropic-ai/sdk';
import { env } from '../env.js';
import { pool } from '../db/pool.js';
import pino from 'pino';

const log = pino({ level: 'debug', name: 'aiAnalyzer' });

export interface ExtractedItem {
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;       // quantity × unitPrice as stated in document
  masterPartId?: string;
  aiExtracted: boolean;
}

export interface AnalysisResult {
  items: ExtractedItem[];
  confidence: number;         // 0-100
  rawText: string;
  warnings: string[];
  // Totals extracted from document
  subtotal: number | null;    // before VAT
  vatAmount: number | null;
  grandTotal: number | null;  // as stated in document
  // Verification
  calculatedTotal: number;    // sum of lineTotal
  totalMatches: boolean | null; // null = cannot verify (no grandTotal in doc)
}

// Mock response when ANTHROPIC_API_KEY is not configured
const MOCK_RESULT: AnalysisResult = {
  items: [
    { description: 'ตรวจสภาพรถยนต์',     quantity: 1, unitPrice: 500,  lineTotal: 500,  aiExtracted: true },
    { description: 'เปลี่ยนน้ำมันเครื่อง', quantity: 1, unitPrice: 1200, lineTotal: 1200, aiExtracted: true },
  ],
  confidence: 0,
  rawText: 'Mock response — ANTHROPIC_API_KEY not set',
  warnings: [],
  subtotal: 1700, vatAmount: null, grandTotal: null,
  calculatedTotal: 1700, totalMatches: null,
};

interface RawClaudeItem {
  description: string;
  quantity:    number;
  unitPrice:   number;
  lineTotal:   number;
}

interface RawClaudeResponse {
  items:       RawClaudeItem[];
  subtotal:    number | null;
  vatAmount:   number | null;
  grandTotal:  number | null;
  confidence:  number;
  rawText:     string;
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

  const prompt = `You are analyzing a Thai auto service quotation/invoice document.
Your job: extract ALL line items completely AND verify that amounts are consistent.

Return ONLY valid JSON (no markdown fences, no explanation):
{
  "items": [
    {
      "description": "ชื่อรายการ (Thai or English)",
      "quantity": 2,
      "unitPrice": 500,
      "lineTotal": 1000
    }
  ],
  "subtotal": 5000,
  "vatAmount": 350,
  "grandTotal": 5350,
  "confidence": 85,
  "rawText": "one-line summary of the document"
}

Extraction rules:
- Extract EVERY line item visible in the document, no matter how small
- description: exact name as shown (Thai preferred), include part codes if present
- quantity: numeric value (default 1 if not shown)
- unitPrice: unit price in THB — plain number, no commas, no ฿ symbol
- lineTotal: quantity × unitPrice AS SHOWN in the document (if shown); if not shown, calculate it yourself
- subtotal: pre-VAT total if shown, else sum of all lineTotals; null if not present
- vatAmount: VAT amount in THB if shown, else null
- grandTotal: the final total amount AS PRINTED in the document (including VAT); null if not present
- confidence: 0–100 reflecting how clearly you could read the document
- rawText: 1-line summary only (e.g. "ใบเสนอราคา Toyota Camry จำนวน 4 รายการ ยอดรวม 8,560 บาท")

IMPORTANT: Do NOT skip any line item. If you are unsure of a value, make your best estimate and lower the confidence score accordingly.
Return ONLY valid JSON — nothing else.`;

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
      items: [], confidence: 0, rawText: '', warnings: [`Claude API error: ${errMsg}`],
      subtotal: null, vatAmount: null, grandTotal: null, calculatedTotal: 0, totalMatches: null,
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
      items: [], confidence: 0, rawText: rawContent,
      warnings: [`JSON parse error: ${parseMsg} | Raw: ${rawContent.slice(0, 200)}`],
      subtotal: null, vatAmount: null, grandTotal: null, calculatedTotal: 0, totalMatches: null,
    };
  }

  const warnings: string[] = [];
  const enrichedItems: ExtractedItem[] = [];

  // ---- Cross-reference with master_parts + build enriched items ------------
  for (const raw of parsed.items ?? []) {
    const qty       = Number(raw.quantity)  || 1;
    const unitPrice = Number(raw.unitPrice) || 0;
    // Prefer document's stated lineTotal; fallback to calculated
    const lineTotal = raw.lineTotal != null && Number(raw.lineTotal) > 0
      ? Number(raw.lineTotal)
      : qty * unitPrice;

    const item: ExtractedItem = {
      description: String(raw.description ?? '').trim(),
      quantity:    qty,
      unitPrice,
      lineTotal,
      aiExtracted: true,
    };

    // Warn if lineTotal in document doesn't match qty × unitPrice
    const expectedLineTotal = qty * unitPrice;
    if (Math.abs(lineTotal - expectedLineTotal) > 1) {
      warnings.push(
        `"${item.description}": ยอดรายการในเอกสาร ฿${lineTotal.toLocaleString()} ไม่ตรงกับ ${qty}×฿${unitPrice.toLocaleString()} = ฿${expectedLineTotal.toLocaleString()}`
      );
    }

    if (item.description) {
      const keyword = item.description.split(/[\s/,]+/)[0] ?? item.description;
      try {
        const { rows } = await pool.query<{ id: string; name_th: string; price_max: string }>(
          `SELECT id, name_th, price_max FROM master_parts
           WHERE name_th ILIKE $1 OR name_en ILIKE $1 LIMIT 1`,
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

  // ---- Verify grand total --------------------------------------------------
  const calculatedTotal = enrichedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const subtotal   = parsed.subtotal  != null ? Number(parsed.subtotal)  : null;
  const vatAmount  = parsed.vatAmount != null ? Number(parsed.vatAmount) : null;
  const grandTotal = parsed.grandTotal != null ? Number(parsed.grandTotal) : null;

  let totalMatches: boolean | null = null;
  if (grandTotal != null && grandTotal > 0) {
    // Allow ±1 baht rounding tolerance
    totalMatches = Math.abs(grandTotal - (subtotal != null ? subtotal + (vatAmount ?? 0) : calculatedTotal + (vatAmount ?? 0))) <= 1;
    if (!totalMatches) {
      const expectedGrand = calculatedTotal + (vatAmount ?? 0);
      warnings.push(
        `⚠️ ยอดรวมไม่ตรง: คำนวณจากรายการได้ ฿${expectedGrand.toLocaleString()} แต่เอกสารระบุ ฿${grandTotal.toLocaleString()} (ต่างกัน ฿${Math.abs(grandTotal - expectedGrand).toLocaleString()})`
      );
    } else {
      // Confirmation message (surfaced as info, not warning)
      warnings.push(`✅ ยอดรวมตรงกัน: ฿${grandTotal.toLocaleString()}`);
    }
  } else {
    warnings.push('ℹ️ ไม่พบยอดรวมในเอกสาร — ไม่สามารถตรวจสอบได้');
  }

  log.info({ calculatedTotal, grandTotal, totalMatches, items: enrichedItems.length }, '[AI] Verification complete');

  return {
    items:           enrichedItems,
    confidence:      Math.min(100, Math.max(0, Number(parsed.confidence) || 0)),
    rawText:         parsed.rawText ?? rawContent,
    warnings,
    subtotal,
    vatAmount,
    grandTotal,
    calculatedTotal,
    totalMatches,
  };
}
