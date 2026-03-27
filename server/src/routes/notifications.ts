import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/notifications?unreadOnly=true
router.get('/', async (req: AuthRequest, res: Response) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  const limit = Math.min(Number(req.query.limit ?? 30), 100);

  const { rows } = await pool.query(
    `SELECT id, event_type, title, body, link, entity_id, entity_type, read_at, created_at
     FROM notifications
     WHERE user_id = $1 ${unreadOnly ? 'AND read_at IS NULL' : ''}
     ORDER BY created_at DESC
     LIMIT $2`,
    [req.user!.id, limit]
  );

  const countRes = await pool.query<{ count: string }>(
    'SELECT COUNT(*) FROM notifications WHERE user_id=$1 AND read_at IS NULL',
    [req.user!.id]
  );

  return sendSuccess(res, {
    items: rows,
    unreadCount: Number(countRes.rows[0].count),
  });
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE notifications SET read_at=NOW()
     WHERE id=$1 AND user_id=$2 AND read_at IS NULL RETURNING id`,
    [req.params.id, req.user!.id]
  );
  if (!rows[0]) return sendError(res, 'Notification not found', 404);
  return sendSuccess(res, { read: true });
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req: AuthRequest, res: Response) => {
  await pool.query(
    'UPDATE notifications SET read_at=NOW() WHERE user_id=$1 AND read_at IS NULL',
    [req.user!.id]
  );
  return sendSuccess(res, { read: true });
});

export default router;
