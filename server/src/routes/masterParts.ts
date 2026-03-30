import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/master-parts/import-candidates  (admin only)
// Must be defined BEFORE /:id route
router.get('/import-candidates', requireRole('admin'), async (_req: AuthRequest, res: Response) => {
  // 1. Get all approved quotation_items grouped by description
  const { rows: items } = await pool.query<{
    description: string;
    avg_price: string;
    times_seen: string;
  }>(`
    SELECT
      qi.description,
      AVG(qi.unit_price)::NUMERIC(12,2) AS avg_price,
      COUNT(*)::INT AS times_seen
    FROM quotation_items qi
    JOIN quotations q ON q.id = qi.quotation_id
    WHERE q.status IN ('approved', 'partially_approved')
      AND qi.approved = TRUE
      AND q.deleted_at IS NULL
    GROUP BY LOWER(qi.description), qi.description
    ORDER BY times_seen DESC, qi.description
  `);

  // 2. For each unique item, check if any master_part matches (ILIKE)
  const { rows: allParts } = await pool.query<{
    id: string; code: string; name_th: string; price_min: string; price_max: string;
  }>(`SELECT id, code, name_th, price_min, price_max FROM master_parts WHERE is_active = TRUE`);

  const candidates = items.map(item => {
    const matchingPart = allParts.find(
      p => p.name_th.toLowerCase() === item.description.toLowerCase()
    ) ?? null;

    return {
      description: item.description,
      avgPrice: parseFloat(item.avg_price),
      timesSeen: parseInt(item.times_seen, 10),
      conflict: matchingPart !== null,
      existingPart: matchingPart
        ? {
            id: matchingPart.id,
            code: matchingPart.code,
            name_th: matchingPart.name_th,
            price_min: parseFloat(matchingPart.price_min),
            price_max: parseFloat(matchingPart.price_max),
          }
        : null,
    };
  });

  return sendSuccess(res, candidates);
});

// POST /api/master-parts/bulk-import  (admin only)
// Must be defined BEFORE /:id route
const bulkImportSchema = z.object({
  items: z.array(
    z.object({
      description: z.string().min(1),
      price: z.number().nonnegative(),
      unit: z.string().optional(),
      partType: z.enum(['OEM', 'Genuine', 'Aftermarket', 'Labor']).default('OEM'),
      action: z.enum(['add', 'skip', 'overwrite']),
      existingId: z.string().uuid().optional(),
    })
  ),
});

router.post('/bulk-import', requireRole('admin'), validate(bulkImportSchema), async (req: AuthRequest, res: Response) => {
  const { items } = req.body as z.infer<typeof bulkImportSchema>;
  const timestamp = Date.now();
  let added = 0;
  let overwritten = 0;
  let skipped = 0;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (item.action === 'skip') {
        skipped++;
        continue;
      }

      if (item.action === 'add') {
        const code = `IMP-${timestamp}-${i}`;
        await client.query(
          `INSERT INTO master_parts (code, name_th, brand, part_type, price_min, price_max, unit)
           VALUES ($1, $2, 'All', $3, $4, $4, $5)`,
          [code, item.description, item.partType, item.price, item.unit ?? null]
        );
        added++;
        continue;
      }

      if (item.action === 'overwrite') {
        if (!item.existingId) {
          await client.query('ROLLBACK');
          return sendError(res, `existingId is required for overwrite action on item: ${item.description}`, 400);
        }
        const { rowCount } = await client.query(
          `UPDATE master_parts SET price_min = $1, price_max = $1, updated_at = NOW() WHERE id = $2`,
          [item.price, item.existingId]
        );
        if (rowCount && rowCount > 0) overwritten++;
        continue;
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return sendSuccess(res, { added, overwritten, skipped });
});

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
    code:     z.string().min(1).optional(),
    nameTh:   z.string().min(1).optional(),
    nameEn:   z.string().optional(),
    brand:    z.string().optional(),
    partType: z.enum(['OEM','Genuine','Aftermarket','Labor']).optional(),
    priceMin: z.number().nonnegative().optional(),
    priceMax: z.number().nonnegative().optional(),
    unit:     z.string().optional(),
    isActive: z.boolean().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);
  const d = result.data;

  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;
  if (d.code     !== undefined) { sets.push(`code = $${idx++}`);      params.push(d.code); }
  if (d.nameTh   !== undefined) { sets.push(`name_th = $${idx++}`);   params.push(d.nameTh); }
  if (d.nameEn   !== undefined) { sets.push(`name_en = $${idx++}`);   params.push(d.nameEn || null); }
  if (d.brand    !== undefined) { sets.push(`brand = $${idx++}`);     params.push(d.brand); }
  if (d.partType !== undefined) { sets.push(`part_type = $${idx++}`); params.push(d.partType); }
  if (d.priceMin !== undefined) { sets.push(`price_min = $${idx++}`); params.push(d.priceMin); }
  if (d.priceMax !== undefined) { sets.push(`price_max = $${idx++}`); params.push(d.priceMax); }
  if (d.unit     !== undefined) { sets.push(`unit = $${idx++}`);      params.push(d.unit || null); }
  if (d.isActive !== undefined) { sets.push(`is_active = $${idx++}`); params.push(d.isActive); }
  params.push(req.params.id);

  try {
    const { rows } = await pool.query(
      `UPDATE master_parts SET ${sets.join(', ')} WHERE id = $${idx} RETURNING id`,
      params
    );
    if (!rows[0]) return sendError(res, 'Part not found', 404);
    return sendSuccess(res, { updated: true });
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Part code already exists', 409);
    throw err;
  }
});

export default router;
