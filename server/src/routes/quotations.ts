import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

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
       q.id, q.total_amount, q.grand_total, q.ai_confidence, q.created_at,
       wo.id AS wo_id, wo.wo_number, wo.service_type, wo.emergency_flag,
       v.plate, v.brand AS vehicle_brand, v.model AS vehicle_model, v.customer_name,
       sc.name_th AS center_name, sc.brand AS center_brand
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = q.service_center_id
     WHERE q.status = 'pending' AND q.deleted_at IS NULL
     ORDER BY wo.emergency_flag DESC, q.created_at ASC`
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
  documentUrl:     z.string().url().optional(),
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

  // Verify WO exists
  const woRes = await pool.query('SELECT id, service_center_id FROM work_orders WHERE id = $1 AND deleted_at IS NULL', [d.workOrderId]);
  if (!woRes.rows[0]) return sendError(res, 'Work order not found', 404);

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

    const qtRes = await client.query<{ id: string }>(
      `INSERT INTO quotations
         (work_order_id, service_center_id, submitted_by, ai_confidence, document_url,
          total_amount, vat_amount, grand_total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [d.workOrderId, scId ?? woRes.rows[0].service_center_id, req.user!.id,
       d.aiConfidence ?? null, d.documentUrl ?? null, totalAmount, vatAmount, grandTotal]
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
    return sendSuccess(res, { id: qtId, grandTotal }, 201);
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
  approvedItemIds: z.array(z.string().uuid()).optional(), // for partial
});

// PATCH /api/quotations/:id/review
router.patch('/:id/review', requireRole('inspector','admin'), validate(approveSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof approveSchema>;

  const qtRes = await pool.query(
    'SELECT id, status FROM quotations WHERE id = $1 AND deleted_at IS NULL',
    [req.params.id]
  );
  if (!qtRes.rows[0]) return sendError(res, 'Quotation not found', 404);
  if (qtRes.rows[0].status !== 'pending') return sendError(res, 'Quotation is not pending', 409);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE quotations
       SET status = $1, reviewed_by = $2, reviewed_at = NOW(),
           rejection_reason = $3, rejection_note = $4, updated_at = NOW()
       WHERE id = $5`,
      [d.action, req.user!.id, d.rejectionReason ?? null, d.rejectionNote ?? null, req.params.id]
    );

    if (d.action === 'partially_approved' && d.approvedItemIds?.length) {
      // Mark all items, then flip approved ones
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
    return sendSuccess(res, { reviewed: true, status: d.action });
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

export default router;
