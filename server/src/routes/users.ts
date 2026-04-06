import { Router, type Response } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { writeAudit } from '../lib/audit.js';

const router = Router();
router.use(requireAuth);

const createUserSchema = z.object({
  email:      z.string().email(),
  password:   z.string().min(8),
  fullName:   z.string().min(1),
  role:       z.enum(['cs_officer','inspector','service_center','payment','admin']),
  department: z.string().optional(),
});

// GET /api/users  (admin: all users; inspector: service_center users only)
router.get('/', async (req: AuthRequest, res: Response) => {
  if (!req.user || !['admin','inspector'].includes(req.user.role)) {
    return sendError(res, 'Forbidden', 403);
  }
  const roleFilter = req.user.role === 'inspector' ? `AND u.role = 'service_center'` : '';
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.role, u.department, u.is_active, u.mfa_enabled,
            u.last_login_at, u.created_at, u.account_expires_at,
            sc.id AS service_center_id, sc.name_th AS service_center_name, sc.code AS service_center_code
     FROM users u
     LEFT JOIN service_centers sc ON sc.user_id = u.id AND sc.deleted_at IS NULL
     WHERE u.deleted_at IS NULL ${roleFilter}
     ORDER BY u.role, u.full_name`
  );
  return sendSuccess(res, rows);
});

// POST /api/users
router.post('/', requireRole('admin'), validate(createUserSchema), async (req: AuthRequest, res: Response) => {
  const { email, password, fullName, role, department } = req.body as z.infer<typeof createUserSchema>;
  const hash = await bcrypt.hash(password, 12);
  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, full_name, role, department)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [email, hash, fullName, role, department ?? null]
    );
    await writeAudit(req, 'create', 'user', rows[0].id, `สร้างผู้ใช้ ${email}`);
    return sendSuccess(res, { id: rows[0].id }, 201);
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Email already exists', 409);
    throw err;
  }
});

const editSchema = z.object({
  fullName:        z.string().min(1).optional(),
  email:           z.string().email().optional(),
  department:      z.string().optional(),
  role:            z.enum(['cs_officer','inspector','service_center','payment','admin']).optional(),
  newPassword:     z.string().min(8).optional(),
  serviceCenterId: z.string().uuid().nullable().optional(),
});

// PATCH /api/users/:id
router.patch('/:id', requireRole('admin'), validate(editSchema), async (req: AuthRequest, res: Response) => {
  // Prevent self-demotion
  if (req.params.id === req.user!.id && (req.body as z.infer<typeof editSchema>).role) {
    return sendError(res, 'Cannot change your own role', 403);
  }

  const d = req.body as z.infer<typeof editSchema>;
  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;
  if (d.fullName    !== undefined) { sets.push(`full_name   = $${idx++}`); params.push(d.fullName); }
  if (d.email       !== undefined) { sets.push(`email       = $${idx++}`); params.push(d.email); }
  if (d.department  !== undefined) { sets.push(`department  = $${idx++}`); params.push(d.department || null); }
  if (d.role        !== undefined) { sets.push(`role        = $${idx++}`); params.push(d.role); }
  if (d.newPassword !== undefined) { sets.push(`password_hash = $${idx++}`); params.push(await bcrypt.hash(d.newPassword, 12)); }
  params.push(req.params.id);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${idx} AND deleted_at IS NULL RETURNING id`,
      params
    );
    if (!rows[0]) { await client.query('ROLLBACK'); return sendError(res, 'User not found', 404); }

    // Link / unlink service center
    if (d.serviceCenterId !== undefined) {
      if (d.serviceCenterId) {
        // Unlink from any previous user, then link to this user
        await client.query(`UPDATE service_centers SET user_id = NULL WHERE user_id = $1 AND id != $2`, [req.params.id, d.serviceCenterId]);
        await client.query(`UPDATE service_centers SET user_id = $1, updated_at = NOW() WHERE id = $2`, [req.params.id, d.serviceCenterId]);
      } else {
        // Unlink: clear user_id for any service center owned by this user
        await client.query(`UPDATE service_centers SET user_id = NULL, updated_at = NOW() WHERE user_id = $1`, [req.params.id]);
      }
    }

    // Revoke tokens if password changed
    if (d.newPassword !== undefined) {
      await client.query(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE user_id=$1 AND revoked_at IS NULL`, [req.params.id]);
    }

    await client.query('COMMIT');
  } catch (err: unknown) {
    await client.query('ROLLBACK');
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Email already exists', 409);
    throw err;
  } finally {
    client.release();
  }

  await writeAudit(req, 'update', 'user', String(req.params.id), 'แก้ไขข้อมูลผู้ใช้');
  return sendSuccess(res, { updated: true });
});

// PATCH /api/users/:id/status
router.patch('/:id/status', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  if (req.params.id === req.user!.id) return sendError(res, 'Cannot deactivate yourself', 403);
  const schema = z.object({ isActive: z.boolean() });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);

  const { rows } = await pool.query(
    `UPDATE users SET is_active=$1, updated_at=NOW() WHERE id=$2 AND deleted_at IS NULL RETURNING id`,
    [result.data.isActive, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'User not found', 404);
  await writeAudit(req, 'update', 'user', rows[0].id, `${result.data.isActive ? 'เปิด' : 'ปิด'}การใช้งาน`);
  return sendSuccess(res, { updated: true });
});

// PATCH /api/users/:id/expiry  (admin: any role; inspector: service_center only)
router.patch('/:id/expiry', async (req: AuthRequest, res: Response) => {
  if (!req.user || !['admin','inspector'].includes(req.user.role)) {
    return sendError(res, 'Forbidden', 403);
  }
  const schema = z.object({ accountExpiresAt: z.string().datetime().nullable() });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);

  // Fetch target user role
  const { rows: target } = await pool.query<{ id: string; role: string }>(
    'SELECT id, role FROM users WHERE id = $1 AND deleted_at IS NULL',
    [req.params.id]
  );
  if (!target[0]) return sendError(res, 'User not found', 404);

  // Inspector can only manage service_center users
  if (req.user.role === 'inspector' && target[0].role !== 'service_center') {
    return sendError(res, 'Forbidden', 403);
  }

  await pool.query(
    'UPDATE users SET account_expires_at = $1, updated_at = NOW() WHERE id = $2',
    [result.data.accountExpiresAt, req.params.id]
  );
  await writeAudit(req, 'update', 'user', String(req.params.id),
    result.data.accountExpiresAt
      ? `กำหนดวันหมดอายุ ${result.data.accountExpiresAt}`
      : 'ล้างวันหมดอายุ'
  );
  return sendSuccess(res, { updated: true });
});

// PATCH /api/users/:id/reset-password  (admin only)
router.patch('/:id/reset-password', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ newPassword: z.string().min(8) });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);

  const hash = await bcrypt.hash(result.data.newPassword, 12);
  const { rows } = await pool.query(
    `UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2 AND deleted_at IS NULL RETURNING id`,
    [hash, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'User not found', 404);
  // Revoke all refresh tokens for security
  await pool.query('UPDATE refresh_tokens SET revoked_at=NOW() WHERE user_id=$1 AND revoked_at IS NULL', [rows[0].id]);
  await writeAudit(req, 'update', 'user', rows[0].id, 'รีเซ็ตรหัสผ่าน');
  return sendSuccess(res, { reset: true });
});

export default router;
