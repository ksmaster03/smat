import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { writeAudit } from '../lib/audit.js';
import { stampApprovalPdf } from '../lib/pdfStamp.js';

const router = Router();
router.use(requireAuth);

// GET /api/quotations?workOrderId=
router.get('/', async (req: AuthRequest, res: Response) => {
  const woId = req.query.workOrderId as string | undefined;
  if (!woId) return sendError(res, 'workOrderId required', 400);

  const { rows } = await pool.query(
    `SELECT q.*,
       u_sub.full_name AS submitted_by_name,
       u_rev.full_name AS reviewed_by_name,
       sc.name_th AS center_name,
       (SELECT json_agg(qi ORDER BY qi.sort_order) FROM quotation_items qi WHERE qi.quotation_id = q.id) AS items
     FROM quotations q
     JOIN users u_sub ON u_sub.id = q.submitted_by
     LEFT JOIN users u_rev ON u_rev.id = q.reviewed_by
     LEFT JOIN service_centers sc ON sc.id = q.service_center_id
     WHERE q.work_order_id = $1 AND q.deleted_at IS NULL
     ORDER BY q.created_at DESC`,
    [woId]
  );
  return sendSuccess(res, rows);
});

// GET /api/quotations/queue — Inspector approval queue
router.get('/queue', requireRole('inspector','admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT
       q.id, q.total_amount, q.grand_total, q.ai_confidence, q.created_at, q.qt_type,
       wo.id AS wo_id, wo.wo_number, wo.service_type, wo.emergency_flag,
       v.plate, v.brand AS vehicle_brand, v.model AS vehicle_model, v.customer_name,
       sc.name_th AS center_name, sc.brand AS center_brand
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = q.service_center_id
     WHERE q.status = 'pending' AND q.deleted_at IS NULL
     ORDER BY q.qt_type DESC, wo.emergency_flag DESC, q.created_at ASC`
  );
  return sendSuccess(res, rows);
});

const itemSchema = z.object({
  description:  z.string().min(1),
  quantity:     z.number().positive(),
  unitPrice:    z.number().nonnegative(),
  masterPartId: z.string().uuid().optional(),
  aiExtracted:  z.boolean().default(false),
  sortOrder:    z.number().default(0),
});

const submitSchema = z.object({
  workOrderId:     z.string().uuid(),
  items:           z.array(itemSchema).min(1),
  aiConfidence:    z.number().min(0).max(100).optional(),
  documentUrl:     z.string().optional(),
  qtType:          z.enum(['quotation', 'summary']).default('quotation'),
});

// POST /api/quotations
router.post('/', requireRole('service_center','admin'), validate(submitSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof submitSchema>;

  // Get service center for this user
  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE',
    [req.user!.id]
  );
  const scId = req.user!.role === 'admin' ? null : scRes.rows[0]?.id;
  if (req.user!.role === 'service_center' && !scId) return sendError(res, 'No service center linked to account', 403);

  // Verify WO exists and check status
  const woRes = await pool.query<{ id: string; service_center_id: string; status: string }>(
    'SELECT id, service_center_id, status FROM work_orders WHERE id = $1 AND deleted_at IS NULL',
    [d.workOrderId]
  );
  if (!woRes.rows[0]) return sendError(res, 'Work order not found', 404);

  // Block QT submission when WO is already In Service (summary is still allowed)
  if (d.qtType === 'quotation' && woRes.rows[0].status === 'In Service') {
    return sendError(res, 'ไม่สามารถส่งใบเสนอราคาได้ — ใบงานนี้อยู่ในสถานะ In Service แล้ว กรุณาส่ง "ใบสรุปยอด" แทน', 422);
  }

  // Check master price compliance per item
  const processedItems = await Promise.all(d.items.map(async (item) => {
    const totalPrice = Number((item.quantity * item.unitPrice).toFixed(2));
    let isWithinMaster = true;

    if (item.masterPartId) {
      const mp = await pool.query(
        'SELECT price_min, price_max FROM master_parts WHERE id = $1 AND is_active = TRUE',
        [item.masterPartId]
      );
      if (mp.rows[0]) {
        isWithinMaster = item.unitPrice <= Number(mp.rows[0].price_max);
      }
    }
    return { ...item, totalPrice, isWithinMaster };
  }));

  const totalAmount = processedItems.reduce((s, i) => s + i.totalPrice, 0);
  const vatAmount   = Number((totalAmount * 0.07).toFixed(2));
  const grandTotal  = Number((totalAmount + vatAmount).toFixed(2));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const prefix = d.qtType === 'summary' ? 'SUM' : 'QT';
    const numRes = await client.query<{ next_doc_number: string }>(`SELECT next_doc_number($1)`, [prefix]);
    const qtNumber = numRes.rows[0].next_doc_number;

    const qtRes = await client.query<{ id: string }>(
      `INSERT INTO quotations
         (work_order_id, service_center_id, submitted_by, ai_confidence, document_url,
          total_amount, vat_amount, grand_total, qt_type, qt_number)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [d.workOrderId, scId ?? woRes.rows[0].service_center_id, req.user!.id,
       d.aiConfidence ?? null, d.documentUrl ?? null, totalAmount, vatAmount, grandTotal, d.qtType, qtNumber]
    );
    const qtId = qtRes.rows[0].id;

    for (const item of processedItems) {
      await client.query(
        `INSERT INTO quotation_items
           (quotation_id, master_part_id, description, quantity, unit_price, total_price,
            is_within_master, ai_extracted, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [qtId, item.masterPartId ?? null, item.description, item.quantity, item.unitPrice,
         item.totalPrice, item.isWithinMaster, item.aiExtracted, item.sortOrder]
      );
    }

    await client.query('COMMIT');

    // ── Auto-approval check ────────────────────────────────────────────────
    let autoApproved = false;
    let fastTrackEligible = false;
    try {
      const cfgRes = await pool.query<{ value: { enabled: boolean; mode: 'auto' | 'flag'; threshold: number } }>(
        "SELECT value FROM system_config WHERE key = 'auto_approve'"
      );
      const cfg = cfgRes.rows[0]?.value;
      if (cfg?.enabled && grandTotal <= (cfg.threshold ?? 5000)) {
        if (cfg.mode === 'auto') {
          await pool.query(
            `UPDATE quotations
             SET status = 'approved', reviewed_at = NOW(),
                 e_signed_by_name = 'ระบบอัตโนมัติ', updated_at = NOW()
             WHERE id = $1`,
            [qtId]
          );
          await pool.query('UPDATE quotation_items SET approved = TRUE WHERE quotation_id = $1', [qtId]);
          await writeAudit(req, 'approve', 'quotation', qtId, `อนุมัติอัตโนมัติ (Auto-approve ≤ ฿${cfg.threshold})`);
          autoApproved = true;
        } else {
          fastTrackEligible = true;
        }
      }
    } catch { /* never let config failure crash the submit */ }

    return sendSuccess(res, { id: qtId, grandTotal, autoApproved, fastTrackEligible }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

const approveSchema = z.object({
  action:          z.enum(['approved','rejected','partially_approved']),
  rejectionReason: z.string().optional(),
  rejectionNote:   z.string().optional(),
  approvedItemIds: z.array(z.string().uuid()).optional(),
  eSigned:         z.boolean().optional(),   // Option A: inspector confirmation checkbox
});

// PATCH /api/quotations/:id/review
router.patch('/:id/review', requireRole('inspector','admin'), validate(approveSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof approveSchema>;

  const qtRes = await pool.query<{ id: string; status: string; document_url: string | null; wo_number: string }>(
    `SELECT q.id, q.status, q.document_url, wo.wo_number
     FROM quotations q JOIN work_orders wo ON wo.id = q.work_order_id
     WHERE q.id = $1 AND q.deleted_at IS NULL`,
    [req.params.id]
  );
  if (!qtRes.rows[0]) return sendError(res, 'Quotation not found', 404);
  if (qtRes.rows[0].status !== 'pending') return sendError(res, 'Quotation is not pending', 409);

  // Fetch inspector full name for e-signature record
  const userRes = await pool.query<{ full_name: string }>(
    'SELECT full_name FROM users WHERE id = $1',
    [req.user!.id]
  );
  const inspectorName = userRes.rows[0]?.full_name ?? req.user!.email;
  const now = new Date();

  // Stamp PDF on every approval (approved / partially_approved)
  let stampedUrl: string | null = null;
  if (d.action !== 'rejected') {
    const stampResult = await stampApprovalPdf({
      documentUrl: qtRes.rows[0].document_url,
      woNumber: qtRes.rows[0].wo_number,
      inspectorName,
      inspectorUserId: req.user!.id,
      action: d.action,
      timestamp: now,
    });
    stampedUrl = stampResult?.stampedUrl ?? null;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE quotations
       SET status = $1, reviewed_by = $2, reviewed_at = $3,
           rejection_reason = $4, rejection_note = $5,
           e_signed_at = $6, e_signed_by_name = $7, e_signed_doc_url = $8,
           updated_at = NOW()
       WHERE id = $9`,
      [
        d.action, req.user!.id, now,
        d.rejectionReason ?? null, d.rejectionNote ?? null,
        d.eSigned ? now : null,
        d.eSigned ? inspectorName : null,
        stampedUrl,
        req.params.id,
      ]
    );

    if (d.action === 'partially_approved' && d.approvedItemIds?.length) {
      await client.query('UPDATE quotation_items SET approved = FALSE WHERE quotation_id = $1', [req.params.id]);
      for (const itemId of d.approvedItemIds) {
        await client.query(
          'UPDATE quotation_items SET approved = TRUE WHERE id = $1 AND quotation_id = $2',
          [itemId, req.params.id]
        );
      }
    } else if (d.action === 'approved') {
      await client.query('UPDATE quotation_items SET approved = TRUE WHERE quotation_id = $1', [req.params.id]);
    }

    await client.query('COMMIT');

    const actionLabel = d.action === 'approved' ? 'อนุมัติ' : d.action === 'rejected' ? 'ปฏิเสธ' : 'อนุมัติบางส่วน';
    await writeAudit(req, d.action, 'quotation', String(req.params.id),
      `${actionLabel} QT${d.eSigned ? ' (E-Signed)' : ''}`);

    return sendSuccess(res, { reviewed: true, status: d.action, eSigned: !!d.eSigned, stampedUrl });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// GET /api/quotations/history — reviewed quotations (inspector + admin)
router.get('/history', requireRole('inspector', 'admin'), async (req: AuthRequest, res: Response) => {
  const search   = (req.query.search   as string | undefined) ?? '';
  const from     = (req.query.from     as string | undefined);
  const to       = (req.query.to       as string | undefined);
  const status   = (req.query.status   as string | undefined);
  const page     = Math.max(1, parseInt(req.query.page  as string ?? '1', 10));
  const limit    = Math.min(100, Math.max(1, parseInt(req.query.limit as string ?? '50', 10)));
  const offset   = (page - 1) * limit;

  const conditions: string[] = ["q.status != 'pending'", 'q.deleted_at IS NULL'];
  const params: unknown[]    = [];
  let p = 1;

  if (search) {
    conditions.push(`(wo.wo_number ILIKE $${p} OR v.plate ILIKE $${p} OR v.customer_name ILIKE $${p} OR sc.name_th ILIKE $${p})`);
    params.push(`%${search}%`); p++;
  }
  if (status) {
    conditions.push(`q.status = $${p}`); params.push(status); p++;
  }
  if (from) {
    conditions.push(`q.reviewed_at >= $${p}`); params.push(from); p++;
  }
  if (to) {
    conditions.push(`q.reviewed_at < ($${p}::date + interval '1 day')`); params.push(to); p++;
  }

  const where = conditions.join(' AND ');

  const [dataRes, countRes] = await Promise.all([
    pool.query(
      `SELECT
         q.id, q.status, q.grand_total, q.ai_confidence, q.reviewed_at,
         q.rejection_reason, q.rejection_note,
         wo.wo_number, wo.service_type, wo.emergency_flag,
         v.plate, v.brand AS vehicle_brand, v.model AS vehicle_model, v.customer_name,
         sc.name_th AS center_name,
         u_sub.full_name AS submitted_by_name,
         u_rev.full_name AS reviewed_by_name
       FROM quotations q
       JOIN work_orders wo ON wo.id = q.work_order_id
       JOIN vehicles v ON v.id = wo.vehicle_id
       LEFT JOIN service_centers sc ON sc.id = q.service_center_id
       JOIN users u_sub ON u_sub.id = q.submitted_by
       LEFT JOIN users u_rev ON u_rev.id = q.reviewed_by
       WHERE ${where}
       ORDER BY q.reviewed_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) AS total
       FROM quotations q
       JOIN work_orders wo ON wo.id = q.work_order_id
       JOIN vehicles v ON v.id = wo.vehicle_id
       LEFT JOIN service_centers sc ON sc.id = q.service_center_id
       WHERE ${where}`,
      params
    ),
  ]);

  return sendSuccess(res, {
    items: dataRes.rows,
    total: parseInt(countRes.rows[0].total, 10),
    page,
    limit,
  });
});

// GET /api/quotations/reject-stats  (inspector + admin)
router.get('/reject-stats', requireRole('inspector', 'admin'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(`
    SELECT
      sc.id   AS center_id,
      sc.name_th AS center_name,
      COUNT(q.id) FILTER (WHERE q.reviewed_at IS NOT NULL) AS total_reviewed,
      COUNT(q.id) FILTER (WHERE q.status = 'rejected') AS rejected,
      ROUND(
        100.0 * COUNT(q.id) FILTER (WHERE q.status = 'rejected')
          / NULLIF(COUNT(q.id) FILTER (WHERE q.reviewed_at IS NOT NULL), 0),
        1
      ) AS reject_rate,
      (
        SELECT q2.rejection_reason
        FROM quotations q2
        WHERE q2.service_center_id = sc.id
          AND q2.status = 'rejected'
          AND q2.rejection_reason IS NOT NULL
          AND q2.deleted_at IS NULL
        GROUP BY q2.rejection_reason
        ORDER BY COUNT(*) DESC
        LIMIT 1
      ) AS top_reason
    FROM service_centers sc
    LEFT JOIN quotations q ON q.service_center_id = sc.id AND q.deleted_at IS NULL
    GROUP BY sc.id, sc.name_th
    ORDER BY reject_rate DESC NULLS LAST
  `);
  return sendSuccess(res, rows);
});

// POST /api/quotations/urgent — create WO + QT without existing WO (service center urgent flow)
const urgentSchema = z.object({
  plate:         z.string().min(1),
  plateProvince: z.string().default('กรุงเทพมหานคร'),
  jobTypeId:     z.string().uuid(),
  items:         z.array(itemSchema).min(1),
  aiConfidence:  z.number().min(0).max(100).optional(),
  documentUrl:   z.string().optional(),
});

router.post('/urgent', requireRole('service_center','admin'), validate(urgentSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof urgentSchema>;

  // Get service center for this user
  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE',
    [req.user!.id]
  );
  const scId = req.user!.role === 'admin' ? null : scRes.rows[0]?.id;
  if (req.user!.role === 'service_center' && !scId) return sendError(res, 'No service center linked to account', 403);

  // Block urgent QT if this plate already has an active WO in "In Service"
  const activeWoCheck = await pool.query(
    `SELECT wo.id FROM work_orders wo
     JOIN vehicles v ON v.id = wo.vehicle_id
     WHERE UPPER(v.plate) = $1 AND wo.status = 'In Service' AND wo.deleted_at IS NULL
     LIMIT 1`,
    [d.plate.toUpperCase()]
  );
  if (activeWoCheck.rows[0]) {
    return sendError(res, 'ทะเบียนนี้มีใบงานที่อยู่ในสถานะ In Service อยู่แล้ว — ไม่สามารถส่ง QT เร่งด่วนได้', 422);
  }

  // Get job type info
  const jtRes = await pool.query<{ name_th: string; category: string }>(
    'SELECT name_th, category FROM master_job_types WHERE id = $1 AND is_active = TRUE',
    [d.jobTypeId]
  );
  if (!jtRes.rows[0]) return sendError(res, 'Job type not found', 404);
  const jobType = jtRes.rows[0];

  // Map category to service_type enum
  const SERVICE_TYPE_MAP: Record<string, string> = {
    General: 'General', Emergency: 'Emergency', Periodic: 'Periodic', Claim: 'Claim',
  };
  const serviceType = SERVICE_TYPE_MAP[jobType.category] ?? 'General';
  const isEmergency = serviceType === 'Emergency';

  // Process items
  const processedItems = await Promise.all(d.items.map(async (item) => {
    const totalPrice = Number((item.quantity * item.unitPrice).toFixed(2));
    let isWithinMaster = true;
    if (item.masterPartId) {
      const mp = await pool.query(
        'SELECT price_min, price_max FROM master_parts WHERE id = $1 AND is_active = TRUE',
        [item.masterPartId]
      );
      if (mp.rows[0]) isWithinMaster = item.unitPrice <= Number(mp.rows[0].price_max);
    }
    return { ...item, totalPrice, isWithinMaster };
  }));

  const totalAmount = processedItems.reduce((s, i) => s + i.totalPrice, 0);
  const vatAmount   = Number((totalAmount * 0.07).toFixed(2));
  const grandTotal  = Number((totalAmount + vatAmount).toFixed(2));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Upsert vehicle by plate (minimal info — CS confirms later)
    const vRes = await client.query<{ id: string }>(
      `INSERT INTO vehicles (plate, plate_province, brand, model, customer_name)
       VALUES ($1,$2,'Unknown','Unknown','รอยืนยัน')
       ON CONFLICT (plate, plate_province) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [d.plate.toUpperCase(), d.plateProvince]
    );
    const vehicleId = vRes.rows[0].id;

    // Create WO with status Scheduled, description notes it needs CS confirmation
    const woRes = await client.query<{ id: string; wo_number: string }>(
      `INSERT INTO work_orders
         (vehicle_id, service_center_id, service_type, emergency_flag, description, status)
       VALUES ($1,$2,$3,$4,$5,'Scheduled')
       RETURNING id, wo_number`,
      [vehicleId, scId, serviceType, isEmergency,
       `[รออนุมัติ CS] ส่ง QT เร่งด่วนโดย Service Center — ประเภทงาน: ${jobType.name_th}`]
    );
    const { id: woId, wo_number } = woRes.rows[0];

    // Create quotation
    const qtRes = await client.query<{ id: string }>(
      `INSERT INTO quotations
         (work_order_id, service_center_id, submitted_by, ai_confidence, document_url,
          total_amount, vat_amount, grand_total, qt_type)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'quotation') RETURNING id`,
      [woId, scId, req.user!.id, d.aiConfidence ?? null, d.documentUrl ?? null,
       totalAmount, vatAmount, grandTotal]
    );
    const qtId = qtRes.rows[0].id;

    for (const item of processedItems) {
      await client.query(
        `INSERT INTO quotation_items
           (quotation_id, master_part_id, description, quantity, unit_price, total_price,
            is_within_master, ai_extracted, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [qtId, item.masterPartId ?? null, item.description, item.quantity, item.unitPrice,
         item.totalPrice, item.isWithinMaster, item.aiExtracted, item.sortOrder]
      );
    }

    await client.query('COMMIT');
    await writeAudit(req, 'create', 'quotation', qtId, `ส่ง QT เร่งด่วน (ไม่มี WO) ${wo_number} ทะเบียน ${d.plate}`);
    return sendSuccess(res, { qtId, woId, wo_number }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// GET /api/quotations/reject-reasons  (inspector + admin)
router.get('/reject-reasons', requireRole('inspector', 'admin'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(`
    SELECT
      COALESCE(rejection_reason, 'ไม่ระบุเหตุผล') AS reason,
      COUNT(*) AS count
    FROM quotations
    WHERE status = 'rejected' AND deleted_at IS NULL
    GROUP BY rejection_reason
    ORDER BY count DESC
    LIMIT 20
  `);
  return sendSuccess(res, rows);
});

// GET /api/quotations/plate-history?plate=&excludeId=  (inspector + admin)
router.get('/plate-history', requireRole('inspector', 'admin'), async (req: AuthRequest, res: Response) => {
  const plate     = req.query.plate     as string | undefined;
  const excludeId = req.query.excludeId as string | undefined;
  if (!plate) return sendError(res, 'plate required', 400);

  const params: (string)[] = [plate];
  const excludeClause = excludeId ? `AND q.id != $2` : '';
  if (excludeId) params.push(excludeId);

  const { rows } = await pool.query(
    `SELECT q.id, q.status, q.grand_total, q.reviewed_at, q.rejection_reason,
       wo.wo_number, wo.service_type
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     WHERE v.plate = $1 AND q.deleted_at IS NULL ${excludeClause}
       AND q.status IN ('approved','partially_approved','rejected','resubmit')
     ORDER BY q.reviewed_at DESC NULLS LAST
     LIMIT 8`,
    params
  );
  return sendSuccess(res, rows);
});

// GET /api/quotations/:id — full quotation detail with items (inspector + admin)
router.get('/:id', requireRole('inspector', 'admin', 'service_center'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT
       q.id, q.status, q.total_amount, q.vat_amount, q.grand_total,
       q.ai_confidence, q.document_url, q.rejection_reason, q.rejection_note,
       q.created_at, q.reviewed_at, q.qt_type,
       q.e_signed_doc_url, q.e_signed_by_name, q.e_signed_at,
       wo.id AS wo_id, wo.wo_number, wo.service_type, wo.emergency_flag,
       wo.description AS wo_description, wo.job_type_id,
       v.plate, v.brand AS vehicle_brand, v.model AS vehicle_model,
       v.year AS vehicle_year, v.color AS vehicle_color,
       v.customer_name, v.customer_phone,
       sc.name_th AS center_name, sc.brand AS center_brand,
       u_sub.full_name AS submitted_by_name,
       u_rev.full_name AS reviewed_by_name,
       doc.file_name AS document_name,
       (SELECT json_agg(qi ORDER BY qi.sort_order) FROM quotation_items qi WHERE qi.quotation_id = q.id) AS items
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = q.service_center_id
     JOIN users u_sub ON u_sub.id = q.submitted_by
     LEFT JOIN users u_rev ON u_rev.id = q.reviewed_by
     LEFT JOIN documents doc ON q.document_url IS NOT NULL
       AND doc.id::text = (regexp_match(q.document_url, '([0-9a-f-]{36})$'))[1]
     WHERE q.id = $1 AND q.deleted_at IS NULL`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Quotation not found', 404);
  return sendSuccess(res, rows[0]);
});

// POST /api/quotations/seed-demo — create demo pending quotations (admin only)
router.post('/seed-demo', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get or create a service center for demo
    let scRes = await client.query<{ id: string; user_id: string }>(
      `SELECT id, user_id FROM service_centers WHERE is_active = TRUE LIMIT 1`
    );
    if (!scRes.rows[0]) return sendError(res, 'No active service center found. Create one first.', 422);
    const sc = scRes.rows[0];

    // Demo vehicles & work orders
    const demos = [
      {
        plate: 'กข-1234', province: 'กรุงเทพมหานคร', brand: 'Toyota', model: 'Camry',
        year: 2022, color: 'สีขาว', customer: 'สมชาย ใจดี', phone: '081-234-5678',
        serviceType: 'General' as const, emergency: false,
        items: [
          { desc: 'น้ำมันเครื่อง 5W-30', qty: 4, price: 350, within: true },
          { desc: 'กรองน้ำมันเครื่อง', qty: 1, price: 180, within: true },
          { desc: 'ค่าแรงช่าง', qty: 1, price: 500, within: true },
        ],
        aiConf: 92,
      },
      {
        plate: 'คง-5678', province: 'กรุงเทพมหานคร', brand: 'Honda', model: 'Civic',
        year: 2021, color: 'สีดำ', customer: 'สมหญิง รักดี', phone: '089-876-5432',
        serviceType: 'Periodic' as const, emergency: false,
        items: [
          { desc: 'แผ่นเบรคหน้า', qty: 1, price: 3500, within: true },
          { desc: 'กรองอากาศ', qty: 1, price: 650, within: true },
          { desc: 'หัวเทียน', qty: 4, price: 450, within: true },
          { desc: 'ค่าแรงช่าง', qty: 2, price: 500, within: true },
        ],
        aiConf: 85,
      },
      {
        plate: 'งจ-9012', province: 'เชียงใหม่', brand: 'Isuzu', model: 'D-Max',
        year: 2020, color: 'สีเทา', customer: 'ประสิทธิ์ งานดี', phone: '062-345-6789',
        serviceType: 'Emergency' as const, emergency: true,
        items: [
          { desc: 'ปั๊มน้ำ (Water Pump)', qty: 1, price: 4800, within: true },
          { desc: 'สายพาน (Timing Belt)', qty: 1, price: 2200, within: false },
          { desc: 'ค่าแรงช่าง', qty: 3, price: 500, within: true },
        ],
        aiConf: 78,
      },
    ];

    const createdIds: string[] = [];

    for (const d of demos) {
      // Upsert vehicle
      const vRes = await client.query<{ id: string }>(
        `INSERT INTO vehicles (plate, plate_province, brand, model, year, color, customer_name, customer_phone)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (plate, plate_province) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [d.plate, d.province, d.brand, d.model, d.year, d.color, d.customer, d.phone]
      );
      const vehicleId = vRes.rows[0].id;

      // Create work order
      const woRes = await client.query<{ id: string }>(
        `INSERT INTO work_orders (vehicle_id, service_center_id, service_type, emergency_flag, status)
         VALUES ($1,$2,$3,$4,'In Service') RETURNING id`,
        [vehicleId, sc.id, d.serviceType, d.emergency]
      );
      const woId = woRes.rows[0].id;

      // Calculate totals
      const totalAmount = d.items.reduce((s, i) => s + i.qty * i.price, 0);
      const vatAmount = Number((totalAmount * 0.07).toFixed(2));
      const grandTotal = Number((totalAmount + vatAmount).toFixed(2));

      // Create quotation
      const qtRes = await client.query<{ id: string }>(
        `INSERT INTO quotations (work_order_id, service_center_id, submitted_by, ai_confidence, total_amount, vat_amount, grand_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [woId, sc.id, sc.user_id, d.aiConf, totalAmount, vatAmount, grandTotal]
      );
      const qtId = qtRes.rows[0].id;

      // Insert items
      for (let i = 0; i < d.items.length; i++) {
        const item = d.items[i];
        await client.query(
          `INSERT INTO quotation_items (quotation_id, description, quantity, unit_price, total_price, is_within_master, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [qtId, item.desc, item.qty, item.price, item.qty * item.price, item.within, i]
        );
      }

      createdIds.push(qtId);
    }

    await client.query('COMMIT');
    return sendSuccess(res, { created: createdIds.length, ids: createdIds }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// ── DRAFT ENDPOINTS ──────────────────────────────────────────────────────────

const draftSchema = z.object({
  workOrderId:  z.string().uuid(),
  items:        z.array(itemSchema).min(1),
  aiConfidence: z.number().min(0).max(100).optional(),
  documentUrl:  z.string().optional(),
  qtType:       z.enum(['quotation','summary']).default('quotation'),
});

// GET /api/quotations/my-drafts
router.get('/my-drafts', requireRole('service_center','admin'), async (req: AuthRequest, res: Response) => {
  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE', [req.user!.id]
  );
  const scId = scRes.rows[0]?.id;
  if (!scId) return sendSuccess(res, []);

  const { rows } = await pool.query(
    `SELECT q.id, q.qt_number, q.status, q.grand_total, q.document_url, q.qt_type,
            q.work_order_id, q.is_urgent, q.created_at, q.updated_at,
            wo.wo_number, wo.service_type, wo.job_type_id, v.plate, v.customer_name
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     WHERE q.service_center_id = $1 AND q.status = 'draft' AND q.deleted_at IS NULL
     ORDER BY q.updated_at DESC`,
    [scId]
  );
  return sendSuccess(res, rows);
});

// POST /api/quotations/draft — create or update draft
router.post('/draft', requireRole('service_center','admin'), validate(draftSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof draftSchema>;

  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE', [req.user!.id]
  );
  const scId = scRes.rows[0]?.id;
  if (req.user!.role === 'service_center' && !scId) return sendError(res, 'No service center linked', 403);

  const processedItems = d.items.map(item => ({
    ...item,
    totalPrice: Number((item.quantity * item.unitPrice).toFixed(2)),
    isWithinMaster: true,
  }));
  const totalAmount = processedItems.reduce((s, i) => s + i.totalPrice, 0);
  const vatAmount   = Number((totalAmount * 0.07).toFixed(2));
  const grandTotal  = Number((totalAmount + vatAmount).toFixed(2));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check for existing draft for same WO
    const existing = await client.query<{ id: string; qt_number: string; document_url: string | null }>(
      `SELECT id, qt_number, document_url FROM quotations
       WHERE work_order_id = $1 AND service_center_id = $2 AND status = 'draft' AND qt_type = $3 AND deleted_at IS NULL
       LIMIT 1`,
      [d.workOrderId, scId, d.qtType]
    );

    let qtId: string;
    let qtNumber: string;

    if (existing.rows[0]) {
      // Update existing draft — keep document_url if no new one provided
      qtId = existing.rows[0].id;
      qtNumber = existing.rows[0].qt_number;
      const keepUrl = d.documentUrl ?? existing.rows[0].document_url;
      await client.query(
        `UPDATE quotations SET total_amount=$1, vat_amount=$2, grand_total=$3,
         ai_confidence=$4, document_url=$5, updated_at=NOW()
         WHERE id=$6`,
        [totalAmount, vatAmount, grandTotal, d.aiConfidence ?? null, keepUrl, qtId]
      );
      await client.query('DELETE FROM quotation_items WHERE quotation_id = $1', [qtId]);
    } else {
      // Create new draft with generated number
      const prefix = d.qtType === 'summary' ? 'SUM' : 'QT';
      const numRes = await client.query<{ next_doc_number: string }>(
        `SELECT next_doc_number($1)`, [prefix]
      );
      qtNumber = numRes.rows[0].next_doc_number;
      const qtRes = await client.query<{ id: string }>(
        `INSERT INTO quotations
           (work_order_id, service_center_id, submitted_by, ai_confidence, document_url,
            total_amount, vat_amount, grand_total, qt_type, qt_number, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'draft') RETURNING id`,
        [d.workOrderId, scId, req.user!.id, d.aiConfidence ?? null,
         d.documentUrl ?? null, totalAmount, vatAmount, grandTotal, d.qtType, qtNumber]
      );
      qtId = qtRes.rows[0].id;
    }

    for (const item of processedItems) {
      await client.query(
        `INSERT INTO quotation_items
           (quotation_id, master_part_id, description, quantity, unit_price, total_price,
            is_within_master, ai_extracted, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [qtId, item.masterPartId ?? null, item.description, item.quantity, item.unitPrice,
         item.totalPrice, item.isWithinMaster, item.aiExtracted, item.sortOrder]
      );
    }

    await client.query('COMMIT');
    return sendSuccess(res, { id: qtId, qtNumber, grandTotal }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// POST /api/quotations/:id/submit — submit a draft
router.post('/:id/submit', requireRole('service_center','admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query<{
    id: string; status: string; work_order_id: string; service_center_id: string;
    grand_total: string; qt_type: string;
  }>(
    'SELECT id, status, work_order_id, service_center_id, grand_total, qt_type FROM quotations WHERE id = $1 AND deleted_at IS NULL',
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Quotation not found', 404);
  if (rows[0].status !== 'draft') return sendError(res, 'Quotation is not a draft', 409);

  await pool.query(
    `UPDATE quotations SET status = 'pending', updated_at = NOW() WHERE id = $1`,
    [req.params.id]
  );
  await writeAudit(req, 'submit', 'quotation', String(req.params.id), 'ส่งใบเสนอราคา');
  return sendSuccess(res, { submitted: true });
});

// POST /api/quotations/urgent-draft — save urgent QT draft (creates placeholder WO if needed)
const urgentDraftSchema = z.object({
  plate:        z.string().min(1),
  plateProvince:z.string().default('กรุงเทพมหานคร'),
  jobTypeId:    z.string().uuid(),
  items:        z.array(itemSchema).min(1),
  aiConfidence: z.number().min(0).max(100).optional(),
  documentUrl:  z.string().optional(),
  draftId:      z.string().uuid().optional(), // existing draft to update
});

router.post('/urgent-draft', requireRole('service_center','admin'), validate(urgentDraftSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof urgentDraftSchema>;

  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1 AND is_active = TRUE', [req.user!.id]
  );
  let scId = scRes.rows[0]?.id;
  if (req.user!.role === 'service_center' && !scId) return sendError(res, 'No service center linked', 403);
  // Admin with no linked SC — fallback to first active SC
  if (!scId) {
    const fallback = await pool.query<{ id: string }>(
      'SELECT id FROM service_centers WHERE is_active = TRUE ORDER BY created_at LIMIT 1'
    );
    scId = fallback.rows[0]?.id;
    if (!scId) return sendError(res, 'No active service center found', 404);
  }

  const jtRes = await pool.query<{ name_th: string; category: string }>(
    'SELECT name_th, category FROM master_job_types WHERE id = $1 AND is_active = TRUE', [d.jobTypeId]
  );
  if (!jtRes.rows[0]) return sendError(res, 'Job type not found', 404);
  const jobType = jtRes.rows[0];

  const SERVICE_TYPE_MAP: Record<string, string> = {
    General: 'General', Emergency: 'Emergency', Periodic: 'Periodic', Claim: 'Claim',
  };
  const serviceType = SERVICE_TYPE_MAP[jobType.category] ?? 'General';
  const isEmergency = serviceType === 'Emergency';

  const processedItems = d.items.map(item => ({
    ...item,
    totalPrice: Number((item.quantity * item.unitPrice).toFixed(2)),
    isWithinMaster: true,
  }));
  const totalAmount = processedItems.reduce((s, i) => s + i.totalPrice, 0);
  const vatAmount   = Number((totalAmount * 0.07).toFixed(2));
  const grandTotal  = Number((totalAmount + vatAmount).toFixed(2));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let qtId: string;
    let qtNumber: string;
    let woId: string;
    let woNumber: string;

    if (d.draftId) {
      // Update existing urgent draft
      const existing = await client.query<{
        id: string; qt_number: string; document_url: string | null; work_order_id: string;
      }>(
        `SELECT q.id, q.qt_number, q.document_url, q.work_order_id
         FROM quotations q
         WHERE q.id = $1 AND q.status = 'draft' AND q.is_urgent = TRUE AND q.deleted_at IS NULL`,
        [d.draftId]
      );
      if (!existing.rows[0]) return sendError(res, 'Urgent draft not found', 404);

      qtId = existing.rows[0].id;
      qtNumber = existing.rows[0].qt_number;
      woId = existing.rows[0].work_order_id;

      const woRes = await client.query<{ wo_number: string }>(
        'SELECT wo_number FROM work_orders WHERE id = $1', [woId]
      );
      woNumber = woRes.rows[0]?.wo_number ?? '';

      const keepUrl = d.documentUrl ?? existing.rows[0].document_url;
      await client.query(
        `UPDATE quotations SET total_amount=$1, vat_amount=$2, grand_total=$3,
         ai_confidence=$4, document_url=$5, updated_at=NOW() WHERE id=$6`,
        [totalAmount, vatAmount, grandTotal, d.aiConfidence ?? null, keepUrl, qtId]
      );
      // Update job type on WO in case it was changed
      await client.query(
        'UPDATE work_orders SET job_type_id=$1, service_type=$2, emergency_flag=$3, updated_at=NOW() WHERE id=$4',
        [d.jobTypeId, serviceType, isEmergency, woId]
      );
      await client.query('DELETE FROM quotation_items WHERE quotation_id = $1', [qtId]);
    } else {
      // Upsert vehicle
      const vRes = await client.query<{ id: string }>(
        `INSERT INTO vehicles (plate, plate_province, brand, model, customer_name)
         VALUES ($1,$2,'Unknown','Unknown','รอยืนยัน')
         ON CONFLICT (plate, plate_province) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [d.plate.toUpperCase(), d.plateProvince]
      );
      const vehicleId = vRes.rows[0].id;

      // Create placeholder WO
      const woRes = await client.query<{ id: string; wo_number: string }>(
        `INSERT INTO work_orders
           (vehicle_id, service_center_id, service_type, emergency_flag, description, status, job_type_id)
         VALUES ($1,$2,$3,$4,$5,'Scheduled',$6)
         RETURNING id, wo_number`,
        [vehicleId, scId, serviceType, isEmergency,
         `[รออนุมัติ CS] ส่ง QT เร่งด่วนโดย Service Center — ประเภทงาน: ${jobType.name_th}`,
         d.jobTypeId]
      );
      woId     = woRes.rows[0].id;
      woNumber = woRes.rows[0].wo_number;

      // Create draft QT with is_urgent = TRUE
      const numRes = await client.query<{ next_doc_number: string }>(`SELECT next_doc_number('QT')`);
      qtNumber = numRes.rows[0].next_doc_number;
      const qtRes = await client.query<{ id: string }>(
        `INSERT INTO quotations
           (work_order_id, service_center_id, submitted_by, ai_confidence, document_url,
            total_amount, vat_amount, grand_total, qt_type, qt_number, status, is_urgent)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'quotation',$9,'draft',TRUE) RETURNING id`,
        [woId, scId, req.user!.id, d.aiConfidence ?? null, d.documentUrl ?? null,
         totalAmount, vatAmount, grandTotal, qtNumber]
      );
      qtId = qtRes.rows[0].id;
    }

    // Insert items
    for (const item of processedItems) {
      await client.query(
        `INSERT INTO quotation_items
           (quotation_id, master_part_id, description, quantity, unit_price, total_price,
            is_within_master, ai_extracted, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [qtId, item.masterPartId ?? null, item.description, item.quantity, item.unitPrice,
         item.totalPrice, item.isWithinMaster, item.aiExtracted ?? false, item.sortOrder]
      );
    }

    await client.query('COMMIT');
    await writeAudit(req, 'draft', 'quotation', qtId, `บันทึก Draft QT เร่งด่วน ${qtNumber} ทะเบียน ${d.plate}`);
    return sendSuccess(res, { id: qtId, qtNumber, woId, woNumber, plate: d.plate.toUpperCase(), grandTotal }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// DELETE /api/quotations/:id/draft — cancel/delete draft
router.delete('/:id/draft', requireRole('service_center','admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE quotations SET deleted_at = NOW() WHERE id = $1 AND status = 'draft' AND deleted_at IS NULL RETURNING id`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Draft not found', 404);
  await pool.query('DELETE FROM quotation_items WHERE quotation_id = $1', [req.params.id]);
  return sendSuccess(res, { deleted: true });
});

export default router;
