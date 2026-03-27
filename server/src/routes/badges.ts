import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/badges
 * Returns live badge counts for the current user's role.
 * Designed to be polled every 30s from the sidebar.
 */
router.get('/', async (req: AuthRequest, res: Response) => {
  const { id: userId, role } = req.user!;

  // Unread chat rooms: rooms with messages newer than user's last read
  const unreadMsgRes = await pool.query<{ count: string }>(
    `SELECT COUNT(DISTINCT cr.id) AS count
     FROM chat_rooms cr
     JOIN messages m ON m.room_id = cr.id AND m.sender_id != $1
     LEFT JOIN message_reads mr ON mr.room_id = cr.id AND mr.user_id = $1
     WHERE m.created_at > COALESCE(mr.read_at, '1970-01-01'::timestamptz)`,
    [userId]
  );
  const unreadMessages = Number(unreadMsgRes.rows[0]?.count ?? 0);

  let badges: Record<string, number> = { unread_messages: unreadMessages };

  if (role === 'cs_officer' || role === 'admin') {
    const woInboxRes = await pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM work_orders
       WHERE status = 'Scheduled' AND deleted_at IS NULL`,
    );
    badges.wo_inbox = Number(woInboxRes.rows[0]?.count ?? 0);
  }

  if (role === 'service_center' || role === 'admin') {
    // Find this user's service center
    const scRes = await pool.query<{ id: string }>(
      'SELECT id FROM service_centers WHERE user_id=$1 AND deleted_at IS NULL LIMIT 1',
      [userId]
    );
    const scId = scRes.rows[0]?.id;

    if (scId) {
      // WOs needing a QT: In Service with no pending/approved QT
      const pendingQtRes = await pool.query<{ count: string }>(
        `SELECT COUNT(DISTINCT wo.id) AS count
         FROM work_orders wo
         LEFT JOIN quotations q ON q.work_order_id = wo.id
           AND q.status NOT IN ('rejected') AND q.deleted_at IS NULL
         WHERE wo.service_center_id = $1
           AND wo.status IN ('In Service', 'Scheduled')
           AND wo.deleted_at IS NULL
           AND q.id IS NULL`,
        [scId]
      );
      badges.pending_qt = Number(pendingQtRes.rows[0]?.count ?? 0);

      // Waiting parts WOs
      const waitingRes = await pool.query<{ count: string }>(
        `SELECT COUNT(*) AS count FROM work_orders
         WHERE service_center_id=$1 AND status='Waiting Parts' AND deleted_at IS NULL`,
        [scId]
      );
      badges.waiting_parts = Number(waitingRes.rows[0]?.count ?? 0);
    }
  }

  if (role === 'inspector' || role === 'admin') {
    const pendingRes = await pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM quotations
       WHERE status='pending' AND deleted_at IS NULL`,
    );
    badges.pending_review = Number(pendingRes.rows[0]?.count ?? 0);
  }

  return sendSuccess(res, badges);
});

export default router;
