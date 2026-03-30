import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { writeAudit } from '../lib/audit.js';

const router = Router();
router.use(requireAuth);

// GET /api/service-centers
router.get('/', async (req: AuthRequest, res: Response) => {
  const search = req.query.search as string | undefined;
  const brand  = req.query.brand  as string | undefined;
  const tier   = req.query.tier   as string | undefined;

  const conds: string[] = ['sc.deleted_at IS NULL'];
  const params: unknown[] = [];
  let idx = 1;

  if (brand)  { conds.push(`sc.brand = $${idx++}`); params.push(brand); }
  if (tier)   { conds.push(`sc.tier  = $${idx++}`); params.push(tier); }
  if (search) {
    conds.push(`(sc.name_th ILIKE $${idx} OR sc.code ILIKE $${idx})`);
    params.push(`%${search}%`); idx++;
  }

  const { rows } = await pool.query(
    `SELECT sc.*,
       u.full_name AS user_name, u.email AS user_email,
       (SELECT COUNT(*) FROM work_orders wo WHERE wo.service_center_id = sc.id AND wo.deleted_at IS NULL) AS wo_count
     FROM service_centers sc
     LEFT JOIN users u ON u.id = sc.user_id
     WHERE ${conds.join(' AND ')}
     ORDER BY sc.tier ASC, sc.name_th ASC`,
    params
  );
  return sendSuccess(res, rows);
});

// GET /api/service-centers/my/stats — stats for the logged-in service center user
router.get('/my/stats', requireRole('service_center', 'admin'), async (req: AuthRequest, res: Response) => {
  // Find the service center linked to this user
  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE AND deleted_at IS NULL',
    [req.user!.id]
  );
  if (!scRes.rows[0] && req.user!.role !== 'admin') {
    return sendSuccess(res, { active: 0, pending_qt: 0, waiting_parts: 0, done_month: 0 });
  }
  const scId = scRes.rows[0]?.id ?? null;

  const cond = scId ? `wo.service_center_id = '${scId}'` : 'TRUE';

  const { rows } = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE wo.status IN ('Scheduled','In Service'))                                  AS active,
      COUNT(*) FILTER (WHERE wo.status IN ('Scheduled','In Service')
        AND NOT EXISTS (SELECT 1 FROM quotations q WHERE q.work_order_id = wo.id AND q.deleted_at IS NULL)) AS pending_qt,
      COUNT(*) FILTER (WHERE wo.status = 'Waiting Parts')                                              AS waiting_parts,
      COUNT(*) FILTER (WHERE wo.status IN ('Service Finished','Closed')
        AND date_trunc('month', wo.updated_at) = date_trunc('month', NOW()))                           AS done_month
    FROM work_orders wo
    WHERE ${cond} AND wo.deleted_at IS NULL
  `);

  const r = rows[0];
  return sendSuccess(res, {
    active:        Number(r.active),
    pending_qt:    Number(r.pending_qt),
    waiting_parts: Number(r.waiting_parts),
    done_month:    Number(r.done_month),
  });
});

// GET /api/service-centers/my/action-items — grouped work items for My Work dashboard
router.get('/my/action-items', requireRole('service_center', 'admin'), async (req: AuthRequest, res: Response) => {
  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE AND deleted_at IS NULL',
    [req.user!.id]
  );
  if (!scRes.rows[0] && req.user!.role !== 'admin') {
    return sendSuccess(res, { urgent: [], needQt: [], awaitingInspector: [], inService: [] });
  }
  const scId = scRes.rows[0]?.id ?? null;
  const cond = scId ? `wo.service_center_id = '${scId}'` : 'TRUE';

  const { rows } = await pool.query<{
    id: string; wo_number: string; plate: string; status: string;
    service_type: string; emergency_flag: boolean;
    vehicle_brand: string; vehicle_model: string; customer_name: string;
    created_at: string; qt_status: string | null; grand_total: number | null;
  }>(`
    SELECT
      wo.id, wo.wo_number, wo.plate, wo.status, wo.service_type, wo.emergency_flag,
      wo.vehicle_brand, wo.vehicle_model, wo.customer_name, wo.created_at,
      q.status AS qt_status, q.grand_total
    FROM work_orders wo
    LEFT JOIN LATERAL (
      SELECT status, grand_total FROM quotations
      WHERE work_order_id = wo.id AND deleted_at IS NULL
      ORDER BY created_at DESC LIMIT 1
    ) q ON TRUE
    WHERE ${cond}
      AND wo.deleted_at IS NULL
      AND wo.status IN ('Scheduled','In Service','Waiting Parts')
    ORDER BY wo.emergency_flag DESC, wo.created_at ASC
    LIMIT 80
  `);

  const urgent: typeof rows = [];
  const needQt: typeof rows = [];
  const awaitingInspector: typeof rows = [];
  const inService: typeof rows = [];

  for (const wo of rows) {
    if (wo.emergency_flag || wo.status === 'Waiting Parts') {
      urgent.push(wo);
    } else if (!wo.qt_status) {
      needQt.push(wo);
    } else if (wo.qt_status === 'pending') {
      awaitingInspector.push(wo);
    } else {
      inService.push(wo);
    }
  }

  return sendSuccess(res, { urgent, needQt, awaitingInspector, inService });
});

// GET /api/service-centers/:id
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT sc.*, u.full_name AS user_name, u.email AS user_email
     FROM service_centers sc
     LEFT JOIN users u ON u.id = sc.user_id
     WHERE sc.id = $1 AND sc.deleted_at IS NULL`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Service center not found', 404);
  return sendSuccess(res, rows[0]);
});

const createSchema = z.object({
  nameTh:       z.string().min(1),
  code:         z.string().min(1),
  brand:        z.enum(['Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Other']),
  tier:         z.enum(['A','B','C']).default('B'),
  phone:        z.string().optional(),
  email:        z.string().email().optional(),
  address:      z.string().optional(),
  userId:       z.string().uuid().optional(),
  mapsUrl:      z.string().url().optional().or(z.literal('')),
  lat:          z.number().optional(),
  lng:          z.number().optional(),
  openHours:    z.string().optional(),
  googleRating: z.number().min(0).max(5).optional(),
});

// POST /api/service-centers  (admin only)
router.post('/', requireRole('admin'), validate(createSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createSchema>;
  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO service_centers (name_th, code, brand, tier, phone, email, address, user_id, maps_url, lat, lng, open_hours, google_rating)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [d.nameTh, d.code, d.brand, d.tier, d.phone ?? null, d.email ?? null, d.address ?? null, d.userId ?? null,
       d.mapsUrl || null, d.lat ?? null, d.lng ?? null, d.openHours || null, d.googleRating ?? null]
    );
    await writeAudit(req, 'create', 'service_center', rows[0].id, `สร้างศูนย์บริการ ${d.nameTh}`);
    return sendSuccess(res, { id: rows[0].id }, 201);
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Center code already exists', 409);
    throw err;
  }
});

const patchSchema = z.object({
  nameTh:       z.string().optional(),
  brand:        z.enum(['Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Other']).optional(),
  tier:         z.enum(['A','B','C']).optional(),
  phone:        z.string().optional(),
  email:        z.string().email().optional(),
  address:      z.string().optional(),
  userId:       z.string().uuid().nullable().optional(),
  isActive:     z.boolean().optional(),
  mapsUrl:      z.string().url().optional().or(z.literal('')),
  lat:          z.number().optional(),
  lng:          z.number().optional(),
  openHours:    z.string().optional(),
  googleRating: z.number().min(0).max(5).optional(),
});

// PATCH /api/service-centers/:id  (admin only)
router.patch('/:id', requireRole('admin'), validate(patchSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof patchSchema>;
  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;

  if (d.nameTh   !== undefined) { sets.push(`name_th   = $${idx++}`); params.push(d.nameTh); }
  if (d.brand    !== undefined) { sets.push(`brand     = $${idx++}`); params.push(d.brand); }
  if (d.tier     !== undefined) { sets.push(`tier      = $${idx++}`); params.push(d.tier); }
  if (d.phone    !== undefined) { sets.push(`phone     = $${idx++}`); params.push(d.phone); }
  if (d.email    !== undefined) { sets.push(`email     = $${idx++}`); params.push(d.email); }
  if (d.address  !== undefined) { sets.push(`address   = $${idx++}`); params.push(d.address); }
  if (d.userId       !== undefined) { sets.push(`user_id      = $${idx++}`);  params.push(d.userId); }
  if (d.isActive     !== undefined) { sets.push(`is_active    = $${idx++}`);  params.push(d.isActive); }
  if (d.mapsUrl      !== undefined) { sets.push(`maps_url     = $${idx++}`);  params.push(d.mapsUrl || null); }
  if (d.lat          !== undefined) { sets.push(`lat          = $${idx++}`);  params.push(d.lat); }
  if (d.lng          !== undefined) { sets.push(`lng          = $${idx++}`);  params.push(d.lng); }
  if (d.openHours    !== undefined) { sets.push(`open_hours   = $${idx++}`);  params.push(d.openHours || null); }
  if (d.googleRating !== undefined) { sets.push(`google_rating = $${idx++}`); params.push(d.googleRating); }

  params.push(req.params.id);
  const { rows } = await pool.query(
    `UPDATE service_centers SET ${sets.join(', ')} WHERE id = $${idx} AND deleted_at IS NULL RETURNING id`,
    params
  );
  if (!rows[0]) return sendError(res, 'Service center not found', 404);
  await writeAudit(req, 'update', 'service_center', rows[0].id, 'แก้ไขข้อมูลศูนย์บริการ');
  return sendSuccess(res, { updated: true });
});

// DELETE /api/service-centers/:id  (admin only — soft delete)
router.delete('/:id', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE service_centers SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Service center not found', 404);
  await writeAudit(req, 'delete', 'service_center', rows[0].id, 'ลบศูนย์บริการ');
  return sendSuccess(res, { deleted: true });
});

export default router;
