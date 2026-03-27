import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// ---------------------------------------------------------------------------
// POST /api/integrations/sap/sync-parts — admin only
// Accept array of SAP parts, upsert into master_parts
// ---------------------------------------------------------------------------
const sapPartSchema = z.object({
  code:      z.string().min(1),
  name_th:   z.string().min(1),
  name_en:   z.string().optional(),
  brand:     z.string().default('All'),
  part_type: z.enum(['OEM','Genuine','Aftermarket','Labor']).default('OEM'),
  price_min: z.number().nonnegative().default(0),
  price_max: z.number().nonnegative(),
  unit:      z.string().optional(),
});

const syncPartsSchema = z.object({
  parts: z.array(sapPartSchema).min(1),
});

router.post('/sap/sync-parts', requireRole('admin'), validate(syncPartsSchema), async (req: AuthRequest, res: Response) => {
  const { parts } = req.body as z.infer<typeof syncPartsSchema>;

  let upserted = 0;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const part of parts) {
      await client.query(
        `INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (code)
         DO UPDATE SET
           name_th   = EXCLUDED.name_th,
           name_en   = EXCLUDED.name_en,
           brand     = EXCLUDED.brand,
           part_type = EXCLUDED.part_type,
           price_min = EXCLUDED.price_min,
           price_max = EXCLUDED.price_max,
           unit      = EXCLUDED.unit,
           updated_at = NOW()`,
        [
          part.code,
          part.name_th,
          part.name_en ?? null,
          part.brand,
          part.part_type,
          part.price_min,
          part.price_max,
          part.unit ?? null,
        ]
      );
      upserted++;
    }

    await client.query('COMMIT');

    // Log the sync in integration_logs
    await pool.query(
      `INSERT INTO integration_logs
         (integration, direction, endpoint, payload, status_code, success)
       VALUES ('sap_b1', 'inbound', '/api/integrations/sap/sync-parts', $1, 200, TRUE)`,
      [JSON.stringify({ count: upserted })]
    );

    return sendSuccess(res, { upserted, syncedAt: new Date().toISOString() });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// ---------------------------------------------------------------------------
// GET /api/integrations/sap/status — returns last sync timestamp and count
// ---------------------------------------------------------------------------
router.get('/sap/status', requireRole('admin'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT created_at AS last_sync_at, (payload->>'count')::int AS part_count
     FROM integration_logs
     WHERE integration = 'sap_b1' AND direction = 'inbound' AND success = TRUE
     ORDER BY created_at DESC
     LIMIT 1`
  );

  const totalParts = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM master_parts WHERE is_active = TRUE`
  );

  return sendSuccess(res, {
    lastSyncAt:  rows[0]?.last_sync_at ?? null,
    lastCount:   rows[0]?.part_count ?? 0,
    totalParts:  Number(totalParts.rows[0].count),
  });
});

// ---------------------------------------------------------------------------
// GET /api/integrations/export/quotations — admin/inspector — CSV export
// ---------------------------------------------------------------------------
router.get('/export/quotations', requireRole('admin', 'inspector'), async (req: AuthRequest, res: Response) => {
  const dateFrom = req.query.dateFrom as string | undefined;
  const dateTo   = req.query.dateTo   as string | undefined;
  const status   = req.query.status   as string | undefined;

  const conds: string[] = ['q.deleted_at IS NULL'];
  const params: unknown[] = [];
  let idx = 1;

  if (dateFrom) { conds.push(`q.created_at >= $${idx++}`); params.push(dateFrom); }
  if (dateTo)   { conds.push(`q.created_at <= $${idx++}`); params.push(dateTo); }
  if (status)   { conds.push(`q.status = $${idx++}`);      params.push(status); }

  const { rows } = await pool.query(
    `SELECT
       q.id, q.status, q.total_amount, q.vat_amount, q.grand_total, q.ai_confidence,
       q.created_at, q.reviewed_at,
       wo.wo_number,
       v.plate, v.customer_name,
       sc.name_th AS center_name,
       u_sub.full_name AS submitted_by_name,
       u_rev.full_name AS reviewed_by_name
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = q.service_center_id
     JOIN users u_sub ON u_sub.id = q.submitted_by
     LEFT JOIN users u_rev ON u_rev.id = q.reviewed_by
     WHERE ${conds.join(' AND ')}
     ORDER BY q.created_at DESC`,
    params
  );

  // Build CSV — escape commas and quotes
  function csvEscape(val: unknown): string {
    if (val === null || val === undefined) return '';
    const s = String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  const headers = [
    'ID','WO Number','Plate','Customer','Center','Submitted By','Reviewed By',
    'Status','Total (excl VAT)','VAT','Grand Total','AI Confidence (%)','Created At','Reviewed At'
  ];

  const csvRows = rows.map(r => [
    r.id, r.wo_number, r.plate, r.customer_name, r.center_name,
    r.submitted_by_name, r.reviewed_by_name, r.status,
    r.total_amount, r.vat_amount, r.grand_total, r.ai_confidence,
    r.created_at ? new Date(r.created_at).toISOString() : '',
    r.reviewed_at ? new Date(r.reviewed_at).toISOString() : '',
  ].map(csvEscape).join(','));

  const csv = [headers.join(','), ...csvRows].join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="quotations_${Date.now()}.csv"`);
  return res.send(csv);
});

// ---------------------------------------------------------------------------
// GET /api/integrations/export/audit — admin — CSV export of audit_logs
// ---------------------------------------------------------------------------
router.get('/export/audit', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const dateFrom = req.query.dateFrom as string | undefined;
  const dateTo   = req.query.dateTo   as string | undefined;
  const action   = req.query.action   as string | undefined;

  const conds: string[] = ['1=1'];
  const params: unknown[] = [];
  let idx = 1;

  if (dateFrom) { conds.push(`a.created_at >= $${idx++}`); params.push(dateFrom); }
  if (dateTo)   { conds.push(`a.created_at <= $${idx++}`); params.push(dateTo); }
  if (action)   { conds.push(`a.action = $${idx++}`);       params.push(action); }

  const { rows } = await pool.query(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.description,
            a.ip_address, a.user_email, a.created_at,
            u.full_name AS user_name, u.role AS user_role
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     WHERE ${conds.join(' AND ')}
     ORDER BY a.created_at DESC`,
    params
  );

  function csvEscape(val: unknown): string {
    if (val === null || val === undefined) return '';
    const s = String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  const headers = ['ID','Action','Entity Type','Entity ID','Description','User Name','User Email','User Role','IP Address','Created At'];

  const csvRows = rows.map(r => [
    r.id, r.action, r.entity_type, r.entity_id, r.description,
    r.user_name, r.user_email, r.user_role, r.ip_address,
    r.created_at ? new Date(r.created_at).toISOString() : '',
  ].map(csvEscape).join(','));

  const csv = [headers.join(','), ...csvRows].join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="audit_log_${Date.now()}.csv"`);
  return res.send(csv);
});

export default router;
