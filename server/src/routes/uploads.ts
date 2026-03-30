import { Router, type Request, type Response } from 'express';
import { createWriteStream, mkdirSync, existsSync, createReadStream } from 'fs';
import { join, basename, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomBytes } from 'crypto';
import { pool } from '../db/pool.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = join(__dirname, '../../uploads');
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = new Set(['image/jpeg','image/png','image/webp','application/pdf']);
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

// POST /api/uploads  — multipart/form-data: file, entityType, entityId
router.post('/', requireAuth, async (req: AuthRequest & Request, res: Response) => {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.includes('multipart/form-data')) {
    return sendError(res, 'Content-Type must be multipart/form-data', 400);
  }

  // Manual multipart parse (no multer dependency)
  const boundary = contentType.split('boundary=')[1];
  if (!boundary) return sendError(res, 'No boundary in multipart', 400);

  const chunks: Buffer[] = [];
  let totalSize = 0;

  await new Promise<void>((resolve, reject) => {
    req.on('data', (chunk: Buffer) => {
      totalSize += chunk.length;
      if (totalSize > MAX_SIZE) { reject(new Error('FILE_TOO_LARGE')); return; }
      chunks.push(chunk);
    });
    req.on('end', resolve);
    req.on('error', reject);
  }).catch((err: Error) => {
    if (err.message === 'FILE_TOO_LARGE') return sendError(res, 'File too large (max 20MB)', 413);
    throw err;
  });

  const body = Buffer.concat(chunks).toString('binary');
  const parts = body.split(`--${boundary}`).slice(1, -1);

  let fileBuffer: Buffer | null = null;
  let originalName = 'upload';
  let mimeType = 'application/octet-stream';
  let entityType = '';
  let entityId = '';

  for (const part of parts) {
    const [headerStr, ...bodyParts] = part.split('\r\n\r\n');
    const bodyRaw = bodyParts.join('\r\n\r\n').replace(/\r\n$/, '');
    const headers = headerStr.toLowerCase();

    if (headers.includes('filename=')) {
      const nameMatch = headerStr.match(/filename="([^"]+)"/i);
      if (nameMatch) originalName = nameMatch[1];
      const ctMatch  = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
      if (ctMatch)   mimeType = ctMatch[1].trim();
      fileBuffer = Buffer.from(bodyRaw, 'binary');
    } else {
      const nameMatch = headerStr.match(/name="([^"]+)"/i);
      if (!nameMatch) continue;
      const fieldName = nameMatch[1];
      const value = bodyRaw.trim();
      if (fieldName === 'entityType') entityType = value;
      if (fieldName === 'entityId')   entityId   = value;
    }
  }

  if (!fileBuffer) return sendError(res, 'No file in request', 400);
  if (!ALLOWED_TYPES.has(mimeType)) return sendError(res, 'File type not allowed', 415);
  if (!entityType || !entityId) return sendError(res, 'entityType and entityId required', 400);

  const ext      = extname(originalName) || '.bin';
  const safeName = `${randomBytes(16).toString('hex')}${ext}`;
  const filePath = join(UPLOAD_DIR, safeName);

  await new Promise<void>((resolve, reject) => {
    const ws = createWriteStream(filePath);
    ws.write(fileBuffer!);
    ws.end();
    ws.on('finish', resolve);
    ws.on('error', reject);
  });

  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO documents (entity_type, entity_id, file_name, file_path, file_size, mime_type, uploaded_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [entityType, entityId, basename(originalName), filePath, fileBuffer.length, mimeType, req.user!.id]
  );

  return sendSuccess(res, { id: rows[0].id, fileName: originalName, size: fileBuffer.length }, 201);
});

// GET /api/uploads/serve/:id  — stream file content to browser (accepts ?token= for direct tab opens)
router.get('/serve/:id', async (req: AuthRequest & Request, res: Response) => {
  // Accept token from query string (for direct browser tab opens) or Authorization header
  const queryToken = req.query.token as string | undefined;
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : undefined;
  const token = queryToken ?? headerToken;
  if (!token) return sendError(res, 'Unauthorized', 401);
  try {
    const { verifyAccessToken } = await import('../lib/jwt.js');
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
  } catch {
    return sendError(res, 'Token invalid or expired', 401);
  }
  const { rows } = await pool.query<{ file_path: string; file_name: string; mime_type: string }>(
    'SELECT file_path, file_name, mime_type FROM documents WHERE id = $1',
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'File not found', 404);
  const { file_path, file_name, mime_type } = rows[0];
  if (!existsSync(file_path)) return sendError(res, 'File missing on disk', 404);

  res.setHeader('Content-Type', mime_type);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file_name)}"`);
  createReadStream(file_path).pipe(res as unknown as NodeJS.WritableStream);
});

// GET /api/uploads/:entityType/:entityId
router.get('/:entityType/:entityId', requireAuth, async (req: AuthRequest, res: Response) => {
  const { entityType, entityId } = req.params;
  const { rows } = await pool.query(
    `SELECT id, file_name, file_size, mime_type, created_at
     FROM documents WHERE entity_type=$1 AND entity_id=$2 ORDER BY created_at DESC`,
    [entityType, entityId]
  );
  return sendSuccess(res, rows);
});

export default router;
