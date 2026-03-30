import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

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

  const { rows } = await pool.query(
    `UPDATE service_center_requests
     SET status=$1, review_notes=$2, reviewed_by=$3, reviewed_at=NOW()
     WHERE id=$4 RETURNING id`,
    [result.data.status, result.data.reviewNotes ?? null, req.user!.id, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Request not found', 404);
  return sendSuccess(res, { updated: true });
});

export default router;
