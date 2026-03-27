import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

const listQuerySchema = z.object({
  status:   z.string().optional(),
  search:   z.string().optional(),
  page:     z.coerce.number().min(1).default(1),
  limit:    z.coerce.number().min(1).max(100).default(20),
  from:     z.string().optional(),
  to:       z.string().optional(),
});

// GET /api/work-orders
router.get('/', validate(listQuerySchema, 'query'), async (req: AuthRequest, res: Response) => {
  const { status, search, page, limit, from, to } = req.query as unknown as z.infer<typeof listQuerySchema>;
  const offset = (page - 1) * limit;

  const conditions: string[] = ['wo.deleted_at IS NULL'];
  const params: unknown[] = [];
  let idx = 1;

  // RBAC: service_center only sees their own WOs
  if (req.user!.role === 'service_center') {
    conditions.push(`sc.user_id = $${idx++}`);
    params.push(req.user!.id);
  }

  if (status) { conditions.push(`wo.status = $${idx++}`); params.push(status); }
  if (from)   { conditions.push(`wo.created_at >= $${idx++}`); params.push(from); }
  if (to)     { conditions.push(`wo.created_at <= $${idx++}`); params.push(to); }
  if (search) {
    conditions.push(`(wo.wo_number ILIKE $${idx} OR v.plate ILIKE $${idx} OR v.customer_name ILIKE $${idx})`);
    params.push(`%${search}%`); idx++;
  }

  const where = conditions.join(' AND ');

  const [dataRes, countRes] = await Promise.all([
    pool.query(
      `SELECT
         wo.id, wo.wo_number, wo.status, wo.service_type, wo.emergency_flag,
         wo.scheduled_date, wo.service_start_at, wo.created_at,
         v.plate, v.brand AS vehicle_brand, v.model AS vehicle_model, v.customer_name,
         sc.name_th AS center_name, sc.brand AS center_brand,
         u_cs.full_name AS cs_name,
         (SELECT COUNT(*) FROM quotations q WHERE q.work_order_id = wo.id AND q.deleted_at IS NULL) AS qt_count,
         (SELECT q.status FROM quotations q WHERE q.work_order_id = wo.id AND q.deleted_at IS NULL ORDER BY q.created_at DESC LIMIT 1) AS qt_status
       FROM work_orders wo
       JOIN vehicles v ON v.id = wo.vehicle_id
       LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
       LEFT JOIN users u_cs ON u_cs.id = wo.assigned_cs_id
       WHERE ${where}
       ORDER BY wo.emergency_flag DESC, wo.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    ),
    pool.query(
      `SELECT COUNT(*) AS total FROM work_orders wo
       JOIN vehicles v ON v.id = wo.vehicle_id
       LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
       WHERE ${where}`,
      params
    ),
  ]);

  return sendSuccess(res, {
    items: dataRes.rows,
    total: Number(countRes.rows[0].total),
    page,
    limit,
  });
});

// GET /api/work-orders/:id
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT
       wo.*,
       v.plate, v.plate_province, v.brand AS vehicle_brand, v.model AS vehicle_model,
       v.year AS vehicle_year, v.color, v.customer_name, v.customer_phone, v.contract_number,
       sc.name_th AS center_name, sc.brand AS center_brand, sc.tier AS center_tier,
       sc.phone AS center_phone, sc.email AS center_email,
       u_cs.full_name AS cs_name, u_cs.email AS cs_email,
       u_insp.full_name AS inspector_name
     FROM work_orders wo
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
     LEFT JOIN users u_cs   ON u_cs.id   = wo.assigned_cs_id
     LEFT JOIN users u_insp ON u_insp.id = wo.assigned_inspector_id
     WHERE wo.id = $1 AND wo.deleted_at IS NULL`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Work order not found', 404);

  // IDOR: service_center can only see their assigned WOs
  if (req.user!.role === 'service_center') {
    const sc = await pool.query(
      'SELECT id FROM service_centers WHERE user_id = $1 AND id = $2',
      [req.user!.id, rows[0].service_center_id]
    );
    if (!sc.rows[0]) return sendError(res, 'Forbidden', 403);
  }

  return sendSuccess(res, rows[0]);
});

const createWoSchema = z.object({
  plate:          z.string().min(1),
  plateProvince:  z.string().default('กรุงเทพมหานคร'),
  vehicleBrand:   z.string().min(1),
  vehicleModel:   z.string().min(1),
  vehicleYear:    z.coerce.number().optional(),
  customerName:   z.string().min(1),
  customerPhone:  z.string().optional(),
  contractNumber: z.string().optional(),
  serviceType:    z.enum(['General','Emergency','Periodic','Claim']),
  description:    z.string().optional(),
  scheduledDate:  z.string().optional(),
  serviceCenterId: z.string().uuid().optional(),
  sfRecordId:     z.string().optional(),
});

// POST /api/work-orders
router.post('/', requireRole('cs_officer','admin'), validate(createWoSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createWoSchema>;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Upsert vehicle
    const vRes = await client.query<{ id: string }>(
      `INSERT INTO vehicles (plate, plate_province, brand, model, year, customer_name, customer_phone, contract_number)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (plate, plate_province)
       DO UPDATE SET brand=EXCLUDED.brand, model=EXCLUDED.model, customer_name=EXCLUDED.customer_name, updated_at=NOW()
       RETURNING id`,
      [d.plate, d.plateProvince, d.vehicleBrand, d.vehicleModel, d.vehicleYear ?? null,
       d.customerName, d.customerPhone ?? null, d.contractNumber ?? null]
    );

    const woRes = await client.query<{ id: string; wo_number: string }>(
      `INSERT INTO work_orders
         (vehicle_id, service_center_id, assigned_cs_id, sf_record_id, service_type,
          description, scheduled_date, emergency_flag)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, wo_number`,
      [vRes.rows[0].id, d.serviceCenterId ?? null, req.user!.id, d.sfRecordId ?? null,
       d.serviceType, d.description ?? null, d.scheduledDate ?? null,
       d.serviceType === 'Emergency']
    );

    await client.query('COMMIT');
    return sendSuccess(res, woRes.rows[0], 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// PATCH /api/work-orders/:id/status
router.patch('/:id/status', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    status: z.enum(['Scheduled','In Service','Waiting Parts','Pending Payment','Service Finished','Closed']),
    note:   z.string().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400, result.error.flatten());

  const { status, note } = result.data;
  const role = req.user!.role;

  // Role-based status transition rules
  const allowed: Record<string, string[]> = {
    service_center: ['In Service','Waiting Parts','Service Finished'],
    cs_officer:     ['Scheduled','In Service'],
    inspector:      ['In Service','Waiting Parts'],
    admin:          ['Scheduled','In Service','Waiting Parts','Pending Payment','Service Finished','Closed'],
  };
  if (!allowed[role]?.includes(status)) return sendError(res, 'Status transition not allowed for your role', 403);

  const extra: Record<string, string> = {
    'In Service':       ', service_start_at = COALESCE(service_start_at, NOW())',
    'Service Finished': ', service_finish_at = NOW()',
    'Closed':           ', closed_at = NOW()',
  };

  const { rows } = await pool.query(
    `UPDATE work_orders
     SET status = $1, updated_at = NOW() ${extra[status] ?? ''}
     WHERE id = $2 AND deleted_at IS NULL
     RETURNING id, wo_number, status`,
    [status, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Work order not found', 404);

  return sendSuccess(res, rows[0]);
});

export default router;
