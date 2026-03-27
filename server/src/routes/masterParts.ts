import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/master-parts?brand=&search=
router.get('/', async (req: AuthRequest, res: Response) => {
  const brand  = req.query.brand  as string | undefined;
  const search = req.query.search as string | undefined;

  const conditions = ['is_active = TRUE'];
  const params: unknown[] = [];
  let idx = 1;

  if (brand)  { conditions.push(`brand = $${idx++}`);              params.push(brand); }
  if (search) { conditions.push(`(name_th ILIKE $${idx} OR name_en ILIKE $${idx} OR code ILIKE $${idx})`); params.push(`%${search}%`); idx++; }

  const { rows } = await pool.query(
    `SELECT * FROM master_parts WHERE ${conditions.join(' AND ')} ORDER BY code`,
    params
  );
  return sendSuccess(res, rows);
});

const createSchema = z.object({
  code:      z.string().min(1),
  nameTh:    z.string().min(1),
  nameEn:    z.string().optional(),
  brand:     z.string().default('All'),
  partType:  z.enum(['OEM','Genuine','Aftermarket','Labor']).default('OEM'),
  priceMin:  z.number().nonnegative().default(0),
  priceMax:  z.number().nonnegative(),
  unit:      z.string().optional(),
});

// POST /api/master-parts  (admin only)
router.post('/', requireRole('admin'), validate(createSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createSchema>;
  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [d.code, d.nameTh, d.nameEn ?? null, d.brand, d.partType, d.priceMin, d.priceMax, d.unit ?? null]
    );
    return sendSuccess(res, { id: rows[0].id }, 201);
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Part code already exists', 409);
    throw err;
  }
});

// PATCH /api/master-parts/:id  (admin only)
router.patch('/:id', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    priceMin: z.number().nonnegative().optional(),
    priceMax: z.number().nonnegative().optional(),
    isActive: z.boolean().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);
  const d = result.data;

  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;
  if (d.priceMin !== undefined) { sets.push(`price_min = $${idx++}`); params.push(d.priceMin); }
  if (d.priceMax !== undefined) { sets.push(`price_max = $${idx++}`); params.push(d.priceMax); }
  if (d.isActive !== undefined) { sets.push(`is_active = $${idx++}`); params.push(d.isActive); }
  params.push(req.params.id);

  const { rows } = await pool.query(
    `UPDATE master_parts SET ${sets.join(', ')} WHERE id = $${idx} RETURNING id`,
    params
  );
  if (!rows[0]) return sendError(res, 'Part not found', 404);
  return sendSuccess(res, { updated: true });
});

export default router;
