import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/job-summaries/:woId
router.get('/by-wo/:woId', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT js.*,
       wo.wo_number, v.plate, v.brand AS vehicle_brand, v.model AS vehicle_model,
       sc.name_th AS center_name, sc.code AS center_code,
       u.full_name AS created_by_name
     FROM job_summaries js
     JOIN work_orders wo ON wo.id = js.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
     JOIN users u ON u.id = js.created_by
     WHERE js.work_order_id = $1 AND js.deleted_at IS NULL`,
    [req.params.woId]
  );
  return sendSuccess(res, rows[0] ?? null);
});

// GET /api/job-summaries — list for payment team
router.get('/', requireRole('payment','admin','cs_officer'), async (req: AuthRequest, res: Response) => {
  const flag = req.query.paymentFlag as string | undefined;
  const conditions = ['js.deleted_at IS NULL'];
  const params: unknown[] = [];
  let idx = 1;
  if (flag) { conditions.push(`js.payment_status = $${idx++}`); params.push(flag); }

  const { rows } = await pool.query(
    `SELECT js.id, js.grand_total, js.payment_status, js.has_red_flag, js.service_date, js.created_at,
       wo.wo_number, v.plate, v.customer_name,
       sc.name_th AS center_name
     FROM job_summaries js
     JOIN work_orders wo ON wo.id = js.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY js.has_red_flag DESC, js.created_at DESC`,
    params
  );
  return sendSuccess(res, rows);
});

const extraItemSchema = z.object({
  description: z.string().min(1),
  amount:      z.number().nonnegative(),
  reason:      z.string().min(1),
});

const createSummarySchema = z.object({
  workOrderId:      z.string().uuid(),
  quotationId:      z.string().uuid(),
  mileageAtFinish:  z.coerce.number().int().nonnegative().optional(),
  serviceDate:      z.string(),
  extraItems:       z.array(extraItemSchema).default([]),
  notes:            z.string().optional(),
});

// POST /api/job-summaries
router.post('/', requireRole('service_center','admin'), validate(createSummarySchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createSummarySchema>;

  // Load approved QT
  const qtRes = await pool.query(
    `SELECT q.grand_total, q.total_amount, q.vat_amount, q.status
     FROM quotations q WHERE q.id = $1 AND q.deleted_at IS NULL`,
    [d.quotationId]
  );
  if (!qtRes.rows[0]) return sendError(res, 'Quotation not found', 404);
  if (!['approved','partially_approved'].includes(qtRes.rows[0].status)) {
    return sendError(res, 'Quotation must be approved before creating summary', 409);
  }

  const extraTotal = d.extraItems.reduce((s, i) => s + i.amount, 0);
  const baseTotalExclVat = Number(qtRes.rows[0].total_amount) + extraTotal;
  const vatAmount  = Number((baseTotalExclVat * 0.07).toFixed(2));
  const grandTotal = Number((baseTotalExclVat + vatAmount).toFixed(2));
  const hasRedFlag = d.extraItems.length > 0;

  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO job_summaries
         (work_order_id, quotation_id, created_by, mileage_at_finish, service_date,
          subtotal, vat_amount, grand_total, extra_items_json, has_red_flag)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [d.workOrderId, d.quotationId, req.user!.id,
       d.mileageAtFinish ?? null, d.serviceDate,
       baseTotalExclVat, vatAmount, grandTotal,
       JSON.stringify(d.extraItems), hasRedFlag]
    );

    // Auto-update WO status to Pending Payment
    await pool.query(
      `UPDATE work_orders SET status='Pending Payment', updated_at=NOW() WHERE id=$1`,
      [d.workOrderId]
    );

    return sendSuccess(res, { id: rows[0].id, grandTotal, hasRedFlag }, 201);
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Job summary already exists for this WO', 409);
    throw err;
  }
});

// PATCH /api/job-summaries/:id/payment
router.patch('/:id/payment', requireRole('payment','admin'), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    paymentStatus: z.enum(['pending','partial','complete','hold']),
    notes: z.string().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);
  const { paymentStatus, notes } = result.data;

  const { rows } = await pool.query(
    `UPDATE job_summaries SET payment_status=$1, notes=COALESCE($2,notes), updated_at=NOW()
     WHERE id=$3 AND deleted_at IS NULL RETURNING id, work_order_id`,
    [paymentStatus, notes ?? null, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Job summary not found', 404);

  // Close WO when payment complete
  if (paymentStatus === 'complete') {
    await pool.query(
      `UPDATE work_orders SET status='Closed', closed_at=NOW(), updated_at=NOW() WHERE id=$1`,
      [rows[0].work_order_id]
    );
  }

  return sendSuccess(res, { updated: true });
});

export default router;
