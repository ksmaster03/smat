import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/billing
router.get('/', requireRole('payment','admin','cs_officer'), async (req: AuthRequest, res: Response) => {
  const flag = req.query.flag as string | undefined;
  const conditions = ['1=1'];
  const params: unknown[] = [];
  let idx = 1;
  if (flag) { conditions.push(`br.payment_flag = $${idx++}`); params.push(flag); }

  const { rows } = await pool.query(
    `SELECT br.*, wo.wo_number, v.plate, v.customer_name, sc.name_th AS center_name
     FROM billing_records br
     JOIN work_orders wo ON wo.id = br.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = br.service_center_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY CASE br.payment_flag WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 ELSE 2 END, br.created_at DESC`,
    params
  );
  return sendSuccess(res, rows);
});

// GET /api/billing/by-wo/:woId
router.get('/by-wo/:woId', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT br.*, sc.name_th AS center_name
     FROM billing_records br
     LEFT JOIN service_centers sc ON sc.id = br.service_center_id
     WHERE br.work_order_id = $1
     ORDER BY br.created_at DESC`,
    [req.params.woId]
  );
  return sendSuccess(res, rows);
});

const createBillingSchema = z.object({
  workOrderId:     z.string().uuid(),
  jobSummaryId:    z.string().uuid().optional(),
  invoiceNumber:   z.string().min(1),
  billingDate:     z.string(),
  amountExclVat:   z.number().nonnegative(),
  vatAmount:       z.number().nonnegative(),
  totalInclVat:    z.number().nonnegative(),
  billoneRef:      z.string().optional(),
  notes:           z.string().optional(),
});

// POST /api/billing
router.post('/', requireRole('service_center','payment','admin'), validate(createBillingSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createBillingSchema>;

  // Get service center
  const scRes = await pool.query<{ id: string; service_center_id: string }>(
    `SELECT wo.service_center_id FROM work_orders wo WHERE wo.id = $1`,
    [d.workOrderId]
  );
  if (!scRes.rows[0]) return sendError(res, 'Work order not found', 404);
  const scId = scRes.rows[0].service_center_id;

  // Auto-determine payment flag
  let paymentFlag: 'green' | 'yellow' | 'red' = 'green';
  let flagReason: string | null = null;

  // Check if billing total matches job summary
  if (d.jobSummaryId) {
    const jsRes = await pool.query(
      'SELECT grand_total, has_red_flag FROM job_summaries WHERE id = $1',
      [d.jobSummaryId]
    );
    if (jsRes.rows[0]) {
      const diff = Math.abs(Number(jsRes.rows[0].grand_total) - d.totalInclVat);
      if (jsRes.rows[0].has_red_flag) {
        paymentFlag = 'yellow';
        flagReason = 'มีรายการนอก QT ที่อนุมัติ — ตรวจสอบก่อนชำระ';
      }
      if (diff > 100) {
        paymentFlag = 'red';
        flagReason = `ยอดบิลต่างจากใบสรุปงาน ฿${diff.toLocaleString()}`;
      }
    }
  }

  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO billing_records
         (work_order_id, job_summary_id, service_center_id, invoice_number,
          billing_date, amount_excl_vat, vat_amount, total_incl_vat,
          billone_ref, payment_flag, flag_reason, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [d.workOrderId, d.jobSummaryId ?? null, scId, d.invoiceNumber,
       d.billingDate, d.amountExclVat, d.vatAmount, d.totalInclVat,
       d.billoneRef ?? null, paymentFlag, flagReason, d.notes ?? null]
    );
    return sendSuccess(res, { id: rows[0].id, paymentFlag, flagReason }, 201);
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Invoice number already exists', 409);
    throw err;
  }
});

// PATCH /api/billing/:id/flag
router.patch('/:id/flag', requireRole('payment','admin'), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    paymentFlag: z.enum(['green','yellow','red']),
    flagReason:  z.string().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);

  const { rows } = await pool.query(
    `UPDATE billing_records SET payment_flag=$1, flag_reason=$2, updated_at=NOW()
     WHERE id=$3 RETURNING id`,
    [result.data.paymentFlag, result.data.flagReason ?? null, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Billing record not found', 404);
  return sendSuccess(res, { updated: true });
});

// PATCH /api/billing/:id/pay — mark as paid
router.patch('/:id/pay', requireRole('payment','admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE billing_records SET paid_at=NOW(), payment_flag='green', updated_at=NOW()
     WHERE id=$1 RETURNING id`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Billing record not found', 404);
  return sendSuccess(res, { paid: true });
});

export default router;
