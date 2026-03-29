import { Router, type Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin'));

function maskKey(key: string): string {
  if (key.length <= 8) return key.slice(0, 2) + '...' + key.slice(-2);
  const parts = key.split('-');
  const prefix = parts.length > 1 ? parts[0] + '-' : key.slice(0, 3) + '-';
  return prefix + '...' + key.slice(-4);
}

// GET /api/api-keys
router.get('/', async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT id, name, service, key_masked, is_active, last_used_at, created_at
     FROM api_keys
     ORDER BY created_at DESC`
  );
  return sendSuccess(res, rows);
});

const createSchema = z.object({
  name:    z.string().min(1),
  service: z.enum(['salesforce', 'billone', 'sap', 'textract', 'bedrock']),
  key:     z.string().min(10),
});

// POST /api/api-keys
router.post('/', validate(createSchema), async (req: AuthRequest, res: Response) => {
  const { name, service, key } = req.body as z.infer<typeof createSchema>;
  const keyHash   = await bcrypt.hash(key, 10);
  const keyMasked = maskKey(key);

  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO api_keys (name, service, key_hash, key_masked)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [name, service, keyHash, keyMasked]
  );
  return sendSuccess(res, { id: rows[0].id, key_masked: keyMasked, key_plain: key }, 201);
});

// PATCH /api/api-keys/:id/rotate
router.patch('/:id/rotate', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { rows } = await pool.query('SELECT id FROM api_keys WHERE id = $1', [id]);
  if (!rows[0]) return sendError(res, 'API key not found', 404);

  // Generate a new random key
  const newKey    = `rk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const keyHash   = await bcrypt.hash(newKey, 10);
  const keyMasked = maskKey(newKey);

  await pool.query(
    'UPDATE api_keys SET key_hash = $1, key_masked = $2, updated_at = NOW() WHERE id = $3',
    [keyHash, keyMasked, id]
  );
  return sendSuccess(res, { key_plain: newKey, key_masked: keyMasked });
});

// PATCH /api/api-keys/:id  (toggle active)
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const schema = z.object({ isActive: z.boolean() });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);

  const { rows } = await pool.query(
    'UPDATE api_keys SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
    [result.data.isActive, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'API key not found', 404);
  return sendSuccess(res, { updated: true });
});

export default router;
