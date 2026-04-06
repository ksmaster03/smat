import { Router, type Request, type Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { sendWelcomeEmail } from '../lib/mailer.js';
import { hashToken } from '../lib/jwt.js';
import { env } from '../env.js';

const router = Router();

const registerSchema = z.object({
  centerName:    z.string().min(1),
  brand:         z.enum(['Toyota','Honda','Isuzu','Other']),
  province:      z.string().min(1),
  contactPerson: z.string().min(1),
  phone:         z.string().min(9),
  email:         z.string().email(),
  address:       z.string().optional(),
  notes:         z.string().optional(),
});

// POST /api/public/register  (no auth)
router.post('/register', validate(registerSchema), async (req: Request, res: Response) => {
  const d = req.body as z.infer<typeof registerSchema>;
  await pool.query(
    `INSERT INTO service_center_requests
       (center_name, brand, province, contact_person, phone, email, address, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [d.centerName, d.brand, d.province, d.contactPerson, d.phone, d.email, d.address ?? null, d.notes ?? null]
  );
  return sendSuccess(res, { submitted: true }, 201);
});

// GET /api/public/requests  (admin only)
router.get('/requests', requireAuth, requireRole('admin'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT r.*, u.full_name AS reviewed_by_name
     FROM service_center_requests r
     LEFT JOIN users u ON u.id = r.reviewed_by
     ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC`
  );
  return sendSuccess(res, rows);
});

// PATCH /api/public/requests/:id  (admin only)
router.patch('/requests/:id', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    status:      z.enum(['approved','rejected']),
    reviewNotes: z.string().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);

  // Fetch the request first
  const { rows: reqRows } = await pool.query<{
    id: string; center_name: string; brand: string; province: string;
    contact_person: string; phone: string; email: string; address: string | null;
    status: string;
  }>(
    'SELECT * FROM service_center_requests WHERE id = $1',
    [req.params.id]
  );
  if (!reqRows[0]) return sendError(res, 'Request not found', 404);
  const scReq = reqRows[0];

  if (scReq.status !== 'pending') return sendError(res, 'Request already reviewed', 409);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Update the request status
    await client.query(
      `UPDATE service_center_requests
       SET status=$1, review_notes=$2, reviewed_by=$3, reviewed_at=NOW()
       WHERE id=$4`,
      [result.data.status, result.data.reviewNotes ?? null, req.user!.id, scReq.id]
    );

    if (result.data.status === 'approved') {
      // Check if user with this email already exists
      const { rows: existingUser } = await client.query<{ id: string }>(
        'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
        [scReq.email]
      );

      let userId: string;
      if (existingUser[0]) {
        // Promote existing user to service_center role
        userId = existingUser[0].id;
        await client.query(
          'UPDATE users SET role = $1, is_active = TRUE, updated_at = NOW() WHERE id = $2',
          ['service_center', userId]
        );
      } else {
        // Create new user (no password yet)
        const { rows: newUser } = await client.query<{ id: string }>(
          `INSERT INTO users (email, full_name, role, is_active, password_hash)
           VALUES ($1, $2, 'service_center', TRUE, NULL)
           RETURNING id`,
          [scReq.email, scReq.contact_person]
        );
        userId = newUser[0].id;
      }

      // Create service_center record (generate code from province + random)
      const provinceCode = scReq.province.substring(0, 3).toUpperCase().replace(/\s/g, '');
      const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      const scCode = `SC-${provinceCode}-${suffix}`;

      const { rows: existingSc } = await client.query<{ id: string }>(
        'SELECT id FROM service_centers WHERE user_id = $1 AND deleted_at IS NULL',
        [userId]
      );
      if (!existingSc[0]) {
        await client.query(
          `INSERT INTO service_centers (code, name_th, brand, tier, phone, email, address, user_id)
           VALUES ($1, $2, $3, 'B', $4, $5, $6, $7)`,
          [scCode, scReq.center_name, scReq.brand, scReq.phone, scReq.email, scReq.address, userId]
        );
      }

      // Generate set-password token (24h)
      await client.query(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
        [userId]
      );
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(token);
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await client.query(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [userId, tokenHash, expiresAt]
      );

      await client.query('COMMIT');

      // Send welcome email (outside transaction — non-critical)
      const baseUrl = env.CLIENT_URL.split(',')[0].trim();
      const setPasswordLink = `${baseUrl}/reset-password?token=${token}`;
      await sendWelcomeEmail(scReq.email, scReq.contact_person, scReq.center_name, setPasswordLink).catch(
        (err) => console.error('[mailer] Failed to send welcome email:', err)
      );
    } else {
      await client.query('COMMIT');
    }

    return sendSuccess(res, { updated: true });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

export default router;
