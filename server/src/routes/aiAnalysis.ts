import { Router, type Request, type Response } from 'express';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { analyzeQuotationDocument } from '../lib/aiAnalyzer.js';

const router = Router();
router.use(requireAuth);

const ALLOWED_TYPES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

// POST /api/ai/analyze-quotation
router.post(
  '/analyze-quotation',
  requireRole('service_center', 'admin'),
  async (req: AuthRequest & Request, res: Response) => {
    const contentType = req.headers['content-type'] ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return sendError(res, 'Content-Type must be multipart/form-data', 400);
    }

    const boundary = contentType.split('boundary=')[1];
    if (!boundary) return sendError(res, 'No boundary in multipart', 400);

    // Accumulate raw body
    const chunks: Buffer[] = [];
    let totalSize = 0;
    let oversized = false;

    await new Promise<void>((resolve, reject) => {
      req.on('data', (chunk: Buffer) => {
        totalSize += chunk.length;
        if (totalSize > MAX_SIZE) {
          oversized = true;
          // drain remaining but stop buffering
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', resolve);
      req.on('error', reject);
    });

    if (oversized) {
      return sendError(res, 'File too large (max 10MB)', 413);
    }

    // Parse multipart (same pattern as uploads.ts)
    const body = Buffer.concat(chunks).toString('binary');
    const parts = body.split(`--${boundary}`).slice(1, -1);

    let fileBuffer: Buffer | null = null;
    let mimeType = 'application/octet-stream';

    for (const part of parts) {
      const [headerStr, ...bodyParts] = part.split('\r\n\r\n');
      const bodyRaw = bodyParts.join('\r\n\r\n').replace(/\r\n$/, '');
      const headers = headerStr.toLowerCase();

      if (headers.includes('filename=')) {
        const ctMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
        if (ctMatch) mimeType = ctMatch[1].trim();
        fileBuffer = Buffer.from(bodyRaw, 'binary');
      }
    }

    if (!fileBuffer) return sendError(res, 'No file in request', 400);
    if (!ALLOWED_TYPES.has(mimeType)) {
      return sendError(res, 'File type not allowed (jpeg, png, webp, pdf only)', 415);
    }

    const base64Data = fileBuffer.toString('base64');

    const result = await analyzeQuotationDocument(
      base64Data,
      mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' | 'application/pdf'
    );

    return sendSuccess(res, result);
  }
);

export default router;
