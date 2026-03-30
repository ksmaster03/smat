import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../lib/response.js';

const router = Router();

// GET /api/login-logs?page=1&limit=50&success=&method=&search=
router.get('/', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const page   = Math.max(1, Number(req.query.page)  || 1);
  const limit  = Math.min(100, Number(req.query.limit) || 50);
  const offset = (page - 1) * limit;

  const success = req.query.success as string | undefined; // 'true' | 'false' | ''
  const method  = req.query.method  as string | undefined; // 'password' | 'google' | ''
  const search  = (req.query.search as string | undefined)?.trim();

  const conditions: string[] = [];
  const values: unknown[]    = [];
  let idx = 1;

  if (success === 'true')  { conditions.push(`l.success = TRUE`); }
  if (success === 'false') { conditions.push(`l.success = FALSE`); }
  if (method && ['password', 'google'].includes(method)) {
    conditions.push(`l.method = $${idx++}`); values.push(method);
  }
  if (search) {
    conditions.push(`l.email ILIKE $${idx++}`); values.push(`%${search}%`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query<{ total: string }>(
    `SELECT COUNT(*) AS total FROM login_logs l ${where}`, values
  );
  const total = Number(countRes.rows[0]?.total ?? 0);

  values.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT
       l.id, l.email, l.method, l.success, l.error_msg,
       l.ip_address, l.user_agent, l.created_at,
       u.full_name
     FROM login_logs l
     LEFT JOIN users u ON u.id = l.user_id
     ${where}
     ORDER BY l.created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    values
  );

  return sendSuccess(res, { items: rows, total, page, limit });
});

// DELETE /api/login-logs  (admin — purge logs older than N days)
router.delete('/', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const days = Math.max(1, Number(req.query.days) || 90);
  const { rowCount } = await pool.query(
    `DELETE FROM login_logs WHERE created_at < NOW() - INTERVAL '1 day' * $1`, [days]
  );
  return sendSuccess(res, { deleted: rowCount ?? 0 });
});

export default router;
