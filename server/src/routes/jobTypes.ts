import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/job-types
router.get('/', async (req: AuthRequest, res: Response) => {
  const all = req.query.all === '1';
  const { rows } = await pool.query(
    all
      ? `SELECT * FROM master_job_types ORDER BY category, code`
      : `SELECT * FROM master_job_types WHERE is_active = TRUE ORDER BY category, code`
  );
  return sendSuccess(res, rows);
});

const createSchema = z.object({
  code:       z.string().min(1),
  nameTh:     z.string().min(1),
  nameEn:     z.string().optional(),
  category:   z.enum(['General','Emergency','Periodic','Claim']),
  symptoms:   z.string().optional(),
  avgAmount:  z.number().nonnegative().optional(),
  requiresQt: z.enum(['always','above_5000','never']).default('above_5000'),
});

// POST /api/job-types  (admin only)
router.post('/', requireRole('admin'), validate(createSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createSchema>;
  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO master_job_types (code, name_th, name_en, category, symptoms, avg_amount, requires_qt)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [d.code, d.nameTh, d.nameEn ?? null, d.category, d.symptoms ?? null, d.avgAmount ?? null, d.requiresQt]
    );
    return sendSuccess(res, { id: rows[0].id }, 201);
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Job type code already exists', 409);
    throw err;
  }
});

// PATCH /api/job-types/:id  (admin only)
router.patch('/:id', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    nameTh:     z.string().optional(),
    nameEn:     z.string().optional(),
    category:   z.enum(['General','Emergency','Periodic','Claim']).optional(),
    symptoms:   z.string().optional(),
    avgAmount:  z.number().nonnegative().optional(),
    requiresQt: z.enum(['always','above_5000','never']).optional(),
    isActive:   z.boolean().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);
  const d = result.data;

  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;
  if (d.nameTh    !== undefined) { sets.push(`name_th     = $${idx++}`); params.push(d.nameTh); }
  if (d.nameEn    !== undefined) { sets.push(`name_en     = $${idx++}`); params.push(d.nameEn || null); }
  if (d.category  !== undefined) { sets.push(`category    = $${idx++}`); params.push(d.category); }
  if (d.symptoms  !== undefined) { sets.push(`symptoms    = $${idx++}`); params.push(d.symptoms || null); }
  if (d.avgAmount !== undefined) { sets.push(`avg_amount  = $${idx++}`); params.push(d.avgAmount); }
  if (d.requiresQt !== undefined){ sets.push(`requires_qt = $${idx++}`); params.push(d.requiresQt); }
  if (d.isActive  !== undefined) { sets.push(`is_active   = $${idx++}`); params.push(d.isActive); }
  params.push(req.params.id);

  const { rows } = await pool.query(
    `UPDATE master_job_types SET ${sets.join(', ')} WHERE id = $${idx} RETURNING id`,
    params
  );
  if (!rows[0]) return sendError(res, 'Job type not found', 404);
  return sendSuccess(res, { updated: true });
});

export default router;
