import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { writeAudit } from '../lib/audit.js';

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

// POST /api/work-orders/seed  — create comprehensive mock data (admin only)
router.post('/seed', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get first active service center + its user (for submitting quotations)
    const scRes = await client.query<{ id: string; user_id: string }>(
      `SELECT id, user_id FROM service_centers WHERE is_active = TRUE AND deleted_at IS NULL LIMIT 1`
    );
    if (!scRes.rows[0]) return sendError(res, 'ไม่พบ Service Center ในระบบ กรุณาสร้างก่อน', 422);
    const sc = scRes.rows[0];
    const scUserId = sc.user_id ?? req.user!.id;

    // Get inspector user (for reviewed quotations)
    const inspRes = await client.query<{ id: string }>(
      `SELECT id FROM users WHERE role = 'inspector' AND is_active = TRUE LIMIT 1`
    );
    const inspId = inspRes.rows[0]?.id ?? req.user!.id;

    // ── Mock data ──────────────────────────────────────────────────────────────
    const vehicles = [
      { plate: 'กข 1234', province: 'กรุงเทพมหานคร', brand: 'Toyota',   model: 'Camry',      year: 2022, color: 'ขาว',  customer: 'สมชาย ใจดี',       phone: '081-234-5678', contract: 'CON-2024-00101' },
      { plate: 'คง 5678', province: 'กรุงเทพมหานคร', brand: 'Honda',    model: 'Civic',      year: 2021, color: 'ดำ',   customer: 'สมหญิง รักดี',     phone: '089-876-5432', contract: 'CON-2024-00102' },
      { plate: 'งจ 9012', province: 'เชียงใหม่',      brand: 'Isuzu',    model: 'D-Max',      year: 2020, color: 'เทา', customer: 'ประสิทธิ์ งานดี',   phone: '062-345-6789', contract: 'CON-2024-00103' },
      { plate: 'ฉช 3456', province: 'กรุงเทพมหานคร', brand: 'Mazda',    model: 'CX-5',       year: 2023, color: 'แดง', customer: 'วิภา สุขสันต์',     phone: '091-111-2222', contract: 'CON-2024-00104' },
      { plate: 'ซฌ 7890', province: 'นนทบุรี',        brand: 'Nissan',   model: 'Navara',     year: 2019, color: 'น้ำเงิน', customer: 'อนุชา มีทรัพย์', phone: '083-333-4444', contract: 'CON-2023-00205' },
      { plate: 'ญฎ 2345', province: 'กรุงเทพมหานคร', brand: 'Toyota',   model: 'Fortuner',   year: 2022, color: 'ดำ',   customer: 'ปิยะ โชคดี',       phone: '086-555-6666', contract: 'CON-2024-00306' },
      { plate: 'ฏฐ 6789', province: 'ปทุมธานี',       brand: 'Honda',    model: 'CR-V',       year: 2020, color: 'เงิน', customer: 'สุภา วงศ์สวัสดิ์', phone: '094-777-8888', contract: 'CON-2023-00407' },
      { plate: 'ณด 1357', province: 'สมุทรปราการ',   brand: 'Mitsubishi', model: 'Pajero Sport', year: 2021, color: 'ขาว', customer: 'ธนกร ศรีสุข',  phone: '092-999-0000', contract: 'CON-2024-00508' },
    ];

    const woTemplates: {
      serviceType: 'General'|'Emergency'|'Periodic'|'Claim';
      status: 'Scheduled'|'In Service'|'Waiting Parts'|'Service Finished'|'Closed';
      emergency: boolean;
      description: string;
      qtStatus?: 'pending'|'approved'|'partially_approved'|'rejected';
      items: { desc: string; qty: number; price: number; within: boolean }[];
      aiConf: number;
      daysAgo: number;
    }[] = [
      {
        serviceType: 'General', status: 'In Service', emergency: false, daysAgo: 0,
        description: 'เปลี่ยนถ่ายน้ำมันเครื่อง ตรวจสภาพทั่วไป',
        qtStatus: 'pending',
        items: [
          { desc: 'น้ำมันเครื่อง 5W-30 (4L)', qty: 1, price: 1200, within: true },
          { desc: 'กรองน้ำมันเครื่อง', qty: 1, price: 180, within: true },
          { desc: 'ค่าแรงเปลี่ยนถ่ายน้ำมัน', qty: 1, price: 300, within: true },
        ],
        aiConf: 94,
      },
      {
        serviceType: 'Emergency', status: 'In Service', emergency: true, daysAgo: 0,
        description: 'รถสั่น พวงมาลัยหนัก ไฟเตือนติด — ฉุกเฉิน',
        qtStatus: 'pending',
        items: [
          { desc: 'ปั๊มพวงมาลัยพาวเวอร์', qty: 1, price: 8500, within: true },
          { desc: 'น้ำมันพวงมาลัย', qty: 1, price: 350, within: true },
          { desc: 'ค่าแรงช่างผู้เชี่ยวชาญ', qty: 3, price: 600, within: false },
        ],
        aiConf: 81,
      },
      {
        serviceType: 'Periodic', status: 'In Service', emergency: false, daysAgo: 1,
        description: 'ตรวจตามระยะ 30,000 กม.',
        qtStatus: 'pending',
        items: [
          { desc: 'น้ำมันเครื่อง 0W-20 Synthetic (4L)', qty: 1, price: 1800, within: true },
          { desc: 'กรองน้ำมันเครื่อง', qty: 1, price: 180, within: true },
          { desc: 'กรองอากาศ', qty: 1, price: 650, within: true },
          { desc: 'หัวเทียน Iridium (4 หัว)', qty: 4, price: 420, within: true },
          { desc: 'ค่าแรงตรวจตามระยะ', qty: 2, price: 500, within: true },
        ],
        aiConf: 97,
      },
      {
        serviceType: 'General', status: 'Waiting Parts', emergency: false, daysAgo: 2,
        description: 'เบรคหน้าสึก ต้องเปลี่ยนแผ่นเบรคพร้อมจาน',
        qtStatus: 'approved',
        items: [
          { desc: 'แผ่นเบรคหน้า (OEM)', qty: 1, price: 3200, within: true },
          { desc: 'จานเบรคหน้า', qty: 2, price: 2800, within: true },
          { desc: 'ค่าแรงเปลี่ยนเบรค', qty: 2, price: 500, within: true },
        ],
        aiConf: 88,
      },
      {
        serviceType: 'Claim', status: 'In Service', emergency: false, daysAgo: 1,
        description: 'เคลมประกัน ชนท้าย กันชนหลังแตก',
        qtStatus: 'partially_approved',
        items: [
          { desc: 'กันชนหลัง (OEM)', qty: 1, price: 15000, within: true },
          { desc: 'สีพ่นกันชน', qty: 1, price: 4500, within: false },
          { desc: 'ค่าแรงซ่อมตัวถัง', qty: 4, price: 600, within: true },
        ],
        aiConf: 76,
      },
      {
        serviceType: 'General', status: 'Service Finished', emergency: false, daysAgo: 5,
        description: 'เปลี่ยนยาง 4 เส้น + ตั้งศูนย์',
        qtStatus: 'approved',
        items: [
          { desc: 'ยาง Bridgestone 215/55R17 (4 เส้น)', qty: 4, price: 2800, within: true },
          { desc: 'ค่าถ่วงล้อ + ตั้งศูนย์', qty: 1, price: 800, within: true },
        ],
        aiConf: 99,
      },
      {
        serviceType: 'Periodic', status: 'Closed', emergency: false, daysAgo: 10,
        description: 'ตรวจตามระยะ 10,000 กม. + เปลี่ยนน้ำมันเกียร์',
        qtStatus: 'approved',
        items: [
          { desc: 'น้ำมันเครื่อง 5W-30 (4L)', qty: 1, price: 1200, within: true },
          { desc: 'น้ำมันเกียร์ CVT', qty: 2, price: 950, within: true },
          { desc: 'กรองน้ำมันเครื่อง', qty: 1, price: 180, within: true },
          { desc: 'ค่าแรง', qty: 1, price: 500, within: true },
        ],
        aiConf: 96,
      },
      {
        serviceType: 'General', status: 'Scheduled', emergency: false, daysAgo: -2,
        description: 'นัดหมายล่วงหน้า เปลี่ยนสายพานราวลิ้น',
        items: [], aiConf: 0,
      },
    ];

    const createdWos: string[] = [];

    for (let i = 0; i < woTemplates.length; i++) {
      const t = woTemplates[i];
      const v = vehicles[i % vehicles.length];

      // Upsert vehicle
      const vRes = await client.query<{ id: string }>(
        `INSERT INTO vehicles (plate, plate_province, brand, model, year, color, customer_name, customer_phone, contract_number)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (plate, plate_province) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [v.plate, v.province, v.brand, v.model, v.year, v.color, v.customer, v.phone, v.contract]
      );
      const vehicleId = vRes.rows[0].id;

      // Calculate dates
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - t.daysAgo);
      const scheduledDate = t.status === 'Scheduled'
        ? new Date(Date.now() + Math.abs(t.daysAgo) * 86400000).toISOString().split('T')[0]
        : null;

      // Create work order
      const woRes = await client.query<{ id: string; wo_number: string }>(
        `INSERT INTO work_orders
           (vehicle_id, service_center_id, assigned_cs_id, service_type, description,
            emergency_flag, status, scheduled_date, created_at, updated_at
            ${t.status === 'In Service' || t.status === 'Waiting Parts' || t.status === 'Service Finished' || t.status === 'Closed' ? ', service_start_at' : ''}
            ${t.status === 'Service Finished' || t.status === 'Closed' ? ', service_finish_at' : ''}
            ${t.status === 'Closed' ? ', closed_at' : ''})
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9
            ${t.status === 'In Service' || t.status === 'Waiting Parts' || t.status === 'Service Finished' || t.status === 'Closed' ? ', $9' : ''}
            ${t.status === 'Service Finished' || t.status === 'Closed' ? ', $9' : ''}
            ${t.status === 'Closed' ? ', $9' : ''})
         RETURNING id, wo_number`,
        [vehicleId, sc.id, req.user!.id, t.serviceType, t.description,
         t.emergency, t.status, scheduledDate, createdAt.toISOString()]
      );
      const woId = woRes.rows[0].id;
      createdWos.push(woRes.rows[0].wo_number);

      // Create quotation (if has items)
      if (t.items.length > 0 && t.qtStatus) {
        const totalAmount = t.items.reduce((s, i) => s + i.qty * i.price, 0);
        const vatAmount   = Number((totalAmount * 0.07).toFixed(2));
        const grandTotal  = Number((totalAmount + vatAmount).toFixed(2));

        const reviewedAt = t.qtStatus !== 'pending'
          ? new Date(createdAt.getTime() + 3 * 3600000).toISOString()
          : null;

        const qtRes = await client.query<{ id: string }>(
          `INSERT INTO quotations
             (work_order_id, service_center_id, submitted_by, ai_confidence,
              total_amount, vat_amount, grand_total, status,
              reviewed_by, reviewed_at,
              rejection_reason,
              created_at, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12)
           RETURNING id`,
          [
            woId, sc.id, scUserId, t.aiConf,
            totalAmount, vatAmount, grandTotal, t.qtStatus,
            t.qtStatus !== 'pending' ? inspId : null,
            reviewedAt,
            t.qtStatus === 'rejected' ? 'ราคาเกิน Master Rate' : null,
            createdAt.toISOString(),
          ]
        );
        const qtId = qtRes.rows[0].id;

        for (let j = 0; j < t.items.length; j++) {
          const item = t.items[j];
          const approved =
            t.qtStatus === 'approved'           ? true  :
            t.qtStatus === 'rejected'           ? false :
            t.qtStatus === 'partially_approved' ? j < t.items.length - 1 : null;

          await client.query(
            `INSERT INTO quotation_items
               (quotation_id, description, quantity, unit_price, total_price,
                is_within_master, approved, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [qtId, item.desc, item.qty, item.price, item.qty * item.price,
             item.within, approved, j]
          );
        }
      }
    }

    await client.query('COMMIT');
    return sendSuccess(res, { created: createdWos.length, wo_numbers: createdWos }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// PATCH /api/work-orders/:id  (cs_officer, admin — edit WO metadata, NOT vehicle/customer)
const patchWoSchema = z.object({
  serviceType:      z.enum(['General','Emergency','Periodic','Claim']).optional(),
  description:      z.string().optional(),
  scheduledDate:    z.string().nullable().optional(),
  emergencyFlag:    z.boolean().optional(),
  serviceCenterId:  z.string().uuid().nullable().optional(),
});

router.patch('/:id', requireRole('cs_officer', 'admin'), validate(patchWoSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof patchWoSchema>;
  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;

  if (d.serviceType     !== undefined) { sets.push(`service_type       = $${idx++}`); params.push(d.serviceType); }
  if (d.description     !== undefined) { sets.push(`description        = $${idx++}`); params.push(d.description); }
  if (d.scheduledDate   !== undefined) { sets.push(`scheduled_date     = $${idx++}`); params.push(d.scheduledDate); }
  if (d.emergencyFlag   !== undefined) { sets.push(`emergency_flag     = $${idx++}`); params.push(d.emergencyFlag); }
  if (d.serviceCenterId !== undefined) { sets.push(`service_center_id  = $${idx++}`); params.push(d.serviceCenterId); }

  if (sets.length === 1) return sendError(res, 'No fields to update', 400);

  params.push(req.params.id);
  const { rows } = await pool.query(
    `UPDATE work_orders SET ${sets.join(', ')} WHERE id = $${idx} AND deleted_at IS NULL RETURNING id`,
    params
  );
  if (!rows[0]) return sendError(res, 'Work order not found', 404);
  await writeAudit(req, 'update', 'work_order', rows[0].id, 'แก้ไขข้อมูล Work Order');
  return sendSuccess(res, { updated: true });
});

// GET /api/work-orders/:id/timeline
router.get('/:id/timeline', async (req: AuthRequest, res: Response) => {
  const woId = req.params.id;

  // IDOR check for service_center
  if (req.user!.role === 'service_center') {
    const sc = await pool.query(
      `SELECT wo.id FROM work_orders wo
       JOIN service_centers sc ON sc.id = wo.service_center_id
       WHERE wo.id = $1 AND sc.user_id = $2`,
      [woId, req.user!.id]
    );
    if (!sc.rows[0]) return sendError(res, 'Forbidden', 403);
  }

  const { rows } = await pool.query(
    `SELECT al.id, al.action, al.description, al.created_at, al.user_email,
            u.full_name AS user_name
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     WHERE (al.entity_type = 'work_order' AND al.entity_id = $1::uuid)
        OR (al.entity_type = 'quotation' AND al.entity_id IN (
              SELECT id FROM quotations WHERE work_order_id = $1::uuid AND deleted_at IS NULL
            ))
     ORDER BY al.created_at DESC
     LIMIT 50`,
    [woId]
  );
  return sendSuccess(res, rows);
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
