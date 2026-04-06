import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/billing/approved-qt?woId=<uuid>
router.get('/approved-qt', requireRole('service_center','payment','admin'), async (req: AuthRequest, res: Response) => {
  const woId = req.query.woId as string | undefined;
  if (!woId) return sendError(res, 'woId is required', 400);

  const { rows } = await pool.query(
    `SELECT q.id, q.status, q.grand_total, q.total_amount, q.vat_amount,
            json_agg(
              json_build_object(
                'id', qi.id,
                'description', qi.description,
                'quantity', qi.quantity,
                'unit_price', qi.unit_price,
                'total_price', qi.total_price,
                'sort_order', qi.sort_order
              ) ORDER BY qi.sort_order
            ) AS items
     FROM quotations q
     JOIN quotation_items qi ON qi.quotation_id = q.id
     WHERE q.status IN ('approved','partially_approved')
       AND q.qt_type = 'quotation'
       AND q.work_order_id = $1
       AND q.deleted_at IS NULL
     GROUP BY q.id, q.status, q.grand_total, q.total_amount, q.vat_amount
     ORDER BY q.created_at DESC
     LIMIT 1`,
    [woId]
  );

  return sendSuccess(res, rows[0] ?? null);
});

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
  qtId:            z.string().uuid().optional(),
  invoiceItems:    z.array(z.object({
    description: z.string(),
    quantity:    z.number(),
    unitPrice:   z.number(),
    totalPrice:  z.number(),
  })).optional(),
  documentUrl:     z.string().optional(),
});

// ── BILLING DRAFT ENDPOINTS ──────────────────────────────────────────────────

const draftBillingSchema = createBillingSchema.omit({ invoiceNumber: true });

// GET /api/billing/my-drafts
router.get('/my-drafts', requireRole('service_center','admin'), async (req: AuthRequest, res: Response) => {
  const scRes = await pool.query<{ id: string }>(
    'SELECT id FROM service_centers WHERE user_id = $1', [req.user!.id]
  );
  const scId = scRes.rows[0]?.id;
  if (!scId) return sendSuccess(res, []);

  const { rows } = await pool.query(
    `SELECT br.id, br.invoice_number, br.doc_status, br.total_incl_vat, br.billing_date,
            br.work_order_id, br.created_at, br.updated_at, br.notes,
            wo.wo_number, v.plate, v.customer_name
     FROM billing_records br
     JOIN work_orders wo ON wo.id = br.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     WHERE br.service_center_id = $1 AND br.doc_status = 'draft'
     ORDER BY br.updated_at DESC`,
    [scId]
  );
  return sendSuccess(res, rows);
});

// POST /api/billing/draft
router.post('/draft', requireRole('service_center','admin'), validate(draftBillingSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof draftBillingSchema>;

  const scRes = await pool.query<{ service_center_id: string }>(
    `SELECT wo.service_center_id FROM work_orders wo WHERE wo.id = $1`, [d.workOrderId]
  );
  if (!scRes.rows[0]) return sendError(res, 'Work order not found', 404);
  const scId = scRes.rows[0].service_center_id;

  // Check for existing draft
  const existing = await pool.query<{ id: string; invoice_number: string; document_url: string | null }>(
    `SELECT id, invoice_number, document_url FROM billing_records WHERE work_order_id = $1 AND doc_status = 'draft' LIMIT 1`,
    [d.workOrderId]
  );

  if (existing.rows[0]) {
    const { id, invoice_number, document_url } = existing.rows[0];
    const keepUrl = d.documentUrl ?? document_url;
    await pool.query(
      `UPDATE billing_records SET billing_date=$1, amount_excl_vat=$2, vat_amount=$3,
       total_incl_vat=$4, notes=$5, document_url=$6, updated_at=NOW() WHERE id=$7`,
      [d.billingDate, d.amountExclVat, d.vatAmount, d.totalInclVat, d.notes ?? null, keepUrl, id]
    );
    return sendSuccess(res, { id, invoiceNumber: invoice_number });
  } else {
    const numRes = await pool.query<{ next_doc_number: string }>(`SELECT next_doc_number('BILL')`);
    const invoiceNumber = numRes.rows[0].next_doc_number;
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO billing_records
         (work_order_id, job_summary_id, service_center_id, invoice_number,
          billing_date, amount_excl_vat, vat_amount, total_incl_vat,
          billone_ref, notes, qt_id, invoice_items, match_status, document_url,
          payment_flag, doc_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending',$13,'green','draft') RETURNING id`,
      [d.workOrderId, d.jobSummaryId ?? null, scId, invoiceNumber,
       d.billingDate, d.amountExclVat, d.vatAmount, d.totalInclVat,
       d.billoneRef ?? null, d.notes ?? null, d.qtId ?? null,
       d.invoiceItems ? JSON.stringify(d.invoiceItems) : null,
       d.documentUrl ?? null]
    );
    return sendSuccess(res, { id: rows[0].id, invoiceNumber }, 201);
  }
});

// POST /api/billing/:id/submit
router.post('/:id/submit', requireRole('service_center','admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query<{ id: string; doc_status: string }>(
    `SELECT id, doc_status FROM billing_records WHERE id = $1`, [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Billing record not found', 404);
  if (rows[0].doc_status !== 'draft') return sendError(res, 'Not a draft', 409);

  await pool.query(`UPDATE billing_records SET doc_status = 'submitted', updated_at = NOW() WHERE id = $1`, [req.params.id]);
  return sendSuccess(res, { submitted: true });
});

// DELETE /api/billing/:id/draft
router.delete('/:id/draft', requireRole('service_center','admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `DELETE FROM billing_records WHERE id = $1 AND doc_status = 'draft' RETURNING id`, [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Draft not found', 404);
  return sendSuccess(res, { deleted: true });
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

  // If qtId provided, compare with QT grand_total
  if (d.qtId) {
    const qtRes = await pool.query(
      'SELECT grand_total FROM quotations WHERE id = $1',
      [d.qtId]
    );
    if (qtRes.rows[0]) {
      const diff = Math.abs(Number(qtRes.rows[0].grand_total) - d.totalInclVat);
      if (diff > 1) {
        paymentFlag = 'red';
        flagReason = `ยอด Invoice ต่างจาก QT ฿${diff.toFixed(2)}`;
      } else {
        paymentFlag = 'green';
      }
    }
  } else if (d.jobSummaryId) {
    // Check if billing total matches job summary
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

  const matchStatus = d.qtId
    ? (paymentFlag === 'green' ? 'matched' : 'adjusted')
    : 'pending';

  // If invoiceNumber looks like a draft number (BILL-*), keep it; else generate new
  const finalInvoiceNumber = d.invoiceNumber.startsWith('BILL-')
    ? d.invoiceNumber
    : (await pool.query<{ next_doc_number: string }>(`SELECT next_doc_number('BILL')`)).rows[0].next_doc_number;

  try {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO billing_records
         (work_order_id, job_summary_id, service_center_id, invoice_number,
          billing_date, amount_excl_vat, vat_amount, total_incl_vat,
          billone_ref, payment_flag, flag_reason, notes,
          qt_id, invoice_items, match_status, document_url, doc_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'submitted') RETURNING id`,
      [d.workOrderId, d.jobSummaryId ?? null, scId, finalInvoiceNumber,
       d.billingDate, d.amountExclVat, d.vatAmount, d.totalInclVat,
       d.billoneRef ?? null, paymentFlag, flagReason, d.notes ?? null,
       d.qtId ?? null,
       d.invoiceItems ? JSON.stringify(d.invoiceItems) : null,
       matchStatus,
       d.documentUrl ?? null]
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
