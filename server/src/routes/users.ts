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

// GET /api/users
router.get('/', requireRole('admin'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT id, email, full_name, role, department, is_active, mfa_enabled, last_login_at, created_at
     FROM users WHERE deleted_at IS NULL ORDER BY role, full_name`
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
  fullName:   z.string().min(1).optional(),
  department: z.string().optional(),
  role:       z.enum(['cs_officer','inspector','service_center','payment','admin']).optional(),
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
  if (d.fullName   !== undefined) { sets.push(`full_name   = $${idx++}`); params.push(d.fullName); }
  if (d.department !== undefined) { sets.push(`department  = $${idx++}`); params.push(d.department); }
  if (d.role       !== undefined) { sets.push(`role        = $${idx++}`); params.push(d.role); }
  params.push(req.params.id);

  const { rows } = await pool.query(
    `UPDATE users SET ${sets.join(', ')} WHERE id = $${idx} AND deleted_at IS NULL RETURNING id`,
    params
  );
  if (!rows[0]) return sendError(res, 'User not found', 404);
  await writeAudit(req, 'update', 'user', rows[0].id, 'แก้ไขข้อมูลผู้ใช้');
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
