import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../lib/response.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// GET /api/audit?action=&entityType=&from=&to=&page=&limit=
router.get('/', async (req: AuthRequest, res: Response) => {
  const action     = req.query.action     as string | undefined;
  const entityType = req.query.entityType as string | undefined;
  const from       = req.query.from       as string | undefined;
  const to         = req.query.to         as string | undefined;
  const page       = Math.max(1, Number(req.query.page  ?? 1));
  const limit      = Math.min(100, Number(req.query.limit ?? 50));
  const offset     = (page - 1) * limit;

  const conds: string[] = ['1=1'];
  const params: unknown[] = [];
  let idx = 1;

  if (action)     { conds.push(`a.action = $${idx++}`);      params.push(action); }
  if (entityType) { conds.push(`a.entity_type = $${idx++}`); params.push(entityType); }
  if (from)       { conds.push(`a.created_at >= $${idx++}`); params.push(from); }
  if (to)         { conds.push(`a.created_at <= $${idx++}`); params.push(to); }

  const where = conds.join(' AND ');

  const [dataRes, countRes] = await Promise.all([
    pool.query(
      `SELECT a.id, a.action, a.entity_type, a.entity_id, a.description,
              a.ip_address, a.created_at, a.user_email,
              u.full_name AS user_name, u.role AS user_role
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE ${where}
       ORDER BY a.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    ),
    pool.query(`SELECT COUNT(*) FROM audit_logs a WHERE ${where}`, params),
  ]);

  return sendSuccess(res, {
    items: dataRes.rows,
    total: Number(countRes.rows[0].count),
    page,
    limit,
  });
});

export default router;
