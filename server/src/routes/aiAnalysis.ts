import { Router, type Request, type Response } from 'express';
import { createWriteStream, mkdirSync, existsSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomBytes } from 'crypto';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { analyzeQuotationDocument } from '../lib/aiAnalyzer.js';
import { pool } from '../db/pool.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = join(__dirname, '../../uploads');
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });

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
    let originalName = 'quotation';

    for (const part of parts) {
      const [headerStr, ...bodyParts] = part.split('\r\n\r\n');
      const bodyRaw = bodyParts.join('\r\n\r\n').replace(/\r\n$/, '');
      const headers = headerStr.toLowerCase();

      if (headers.includes('filename=')) {
        const ctMatch   = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
        const nameMatch = headerStr.match(/filename="([^"]+)"/i);
        if (ctMatch)   mimeType     = ctMatch[1].trim();
        if (nameMatch) originalName = nameMatch[1];
        fileBuffer = Buffer.from(bodyRaw, 'binary');
      }
    }

    if (!fileBuffer) return sendError(res, 'No file in request', 400);
    if (!ALLOWED_TYPES.has(mimeType)) {
      return sendError(res, 'File type not allowed (jpeg, png, webp, pdf only)', 415);
    }

    // Save file to disk so inspector can preview it later
    const ext      = extname(originalName) || '.pdf';
    const safeName = `${randomBytes(16).toString('hex')}${ext}`;
    const filePath = join(UPLOAD_DIR, safeName);
    await new Promise<void>((resolve, reject) => {
      const ws = createWriteStream(filePath);
      ws.write(fileBuffer!);
      ws.end();
      ws.on('finish', resolve);
      ws.on('error', reject);
    });
    const { rows: docRows } = await pool.query<{ id: string }>(
      `INSERT INTO documents (entity_type, entity_id, file_name, file_path, file_size, mime_type, uploaded_by)
       VALUES ('quotation_draft', $1, $2, $3, $4, $5, $6) RETURNING id`,
      [req.user!.id, originalName, filePath, fileBuffer.length, mimeType, req.user!.id]
    );
    const fileUrl = `/api/uploads/serve/${docRows[0].id}`;

    const base64Data = fileBuffer.toString('base64');

    const result = await analyzeQuotationDocument(
      base64Data,
      mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' | 'application/pdf'
    );

    return sendSuccess(res, { ...result, fileUrl });
  }
);

export default router;
