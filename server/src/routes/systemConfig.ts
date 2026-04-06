import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { validate } from '../middleware/validate.js';
import { writeAudit } from '../lib/audit.js';

const router = Router();
router.use(requireAuth);

// GET /api/system-config/:key  (all authenticated users for public keys like app_download)
router.get('/:key', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    'SELECT key, value FROM system_config WHERE key = $1',
    [req.params.key]
  );
  if (!rows[0]) return sendError(res, 'Config key not found', 404);
  return sendSuccess(res, rows[0]);
});

const putSchema = z.object({ value: z.record(z.unknown()) });

// PUT /api/system-config/:key  (admin only)
router.put('/:key', requireRole('admin'), validate(putSchema), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `INSERT INTO system_config (key, value, updated_by, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING key`,
    [req.params.key, JSON.stringify(req.body.value), req.user!.id]
  );
  await writeAudit(req, 'update', 'system_config', undefined, `แก้ไข config: ${rows[0].key}`);
  return sendSuccess(res, { updated: true });
});

export default router;
