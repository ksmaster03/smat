import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/messages/rooms — list rooms the user participates in (by WOs assigned)
router.get('/rooms', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT
       cr.id AS room_id, cr.work_order_id,
       wo.wo_number, v.plate, v.brand AS vehicle_brand,
       (SELECT COUNT(*) FROM messages m WHERE m.room_id = cr.id) AS total_messages,
       (SELECT COUNT(*) FROM messages m
        WHERE m.room_id = cr.id
          AND m.created_at > COALESCE(
            (SELECT mr.read_at FROM message_reads mr WHERE mr.user_id=$1 AND mr.room_id=cr.id),
            '1970-01-01'
          )) AS unread_count,
       (SELECT m.body FROM messages m WHERE m.room_id=cr.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
       (SELECT m.created_at FROM messages m WHERE m.room_id=cr.id ORDER BY m.created_at DESC LIMIT 1) AS last_message_at
     FROM chat_rooms cr
     JOIN work_orders wo ON wo.id = cr.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     ORDER BY last_message_at DESC NULLS LAST`,
    [req.user!.id]
  );
  return sendSuccess(res, rows);
});

// GET /api/messages/:woId — paginated messages for a WO
router.get('/:woId', async (req: AuthRequest, res: Response) => {
  const before   = req.query.before as string | undefined;
  const limit    = Math.min(Number(req.query.limit ?? 50), 100);

  const roomRes = await pool.query<{ id: string }>(
    'SELECT id FROM chat_rooms WHERE work_order_id = $1',
    [req.params.woId]
  );
  if (!roomRes.rows[0]) return sendSuccess(res, []);

  const conditions = ['m.room_id = $1'];
  const params: unknown[] = [roomRes.rows[0].id];
  let idx = 2;

  if (before) { conditions.push(`m.created_at < $${idx++}`); params.push(before); }

  const { rows } = await pool.query(
    `SELECT m.id, m.body, m.msg_type, m.file_url, m.created_at,
       u.id AS sender_id, u.full_name AS sender_name, u.role AS sender_role
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY m.created_at DESC
     LIMIT $${idx}`,
    [...params, limit]
  );
  return sendSuccess(res, rows.reverse()); // Return oldest-first
});

const sendSchema = z.object({
  body:    z.string().min(1).max(2000),
  msgType: z.enum(['text','system']).default('text'),
});

// POST /api/messages/:woId — REST fallback for sending (WebSocket preferred)
router.post('/:woId', validate(sendSchema), async (req: AuthRequest, res: Response) => {
  const { body, msgType } = req.body as z.infer<typeof sendSchema>;

  await pool.query(
    `INSERT INTO chat_rooms (work_order_id) VALUES ($1) ON CONFLICT DO NOTHING`,
    [req.params.woId]
  );
  const roomRes = await pool.query<{ id: string }>(
    'SELECT id FROM chat_rooms WHERE work_order_id = $1',
    [req.params.woId]
  );
  if (!roomRes.rows[0]) return sendError(res, 'Room not found', 404);

  const { rows } = await pool.query<{ id: string; created_at: Date }>(
    `INSERT INTO messages (room_id, sender_id, body, msg_type)
     VALUES ($1,$2,$3,$4) RETURNING id, created_at`,
    [roomRes.rows[0].id, req.user!.id, body, msgType]
  );
  return sendSuccess(res, rows[0], 201);
});

export default router;
