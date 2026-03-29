import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../lib/response.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin', 'payment'));

function paginate(req: AuthRequest) {
  const page  = Math.max(1, parseInt(String(req.query.page  ?? '1')));
  const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit ?? '50'))));
  const offset = (page - 1) * limit;
  const dateFrom = String(req.query.dateFrom ?? '2000-01-01');
  const dateTo   = String(req.query.dateTo   ?? new Date().toISOString().slice(0, 10));
  return { page, limit, offset, dateFrom, dateTo };
}

async function runReport(res: Response, countSql: string, itemsSql: string, params: unknown[]) {
  const [countRes, itemsRes] = await Promise.all([
    pool.query<{ total: string }>(countSql, params.slice(0, params.length - 2)),
    pool.query(itemsSql, params),
  ]);
  return sendSuccess(res, {
    items: itemsRes.rows,
    total: parseInt(countRes.rows[0].total),
  });
}

// GET /api/reports/spare-car-daily
router.get('/spare-car-daily', async (req: AuthRequest, res: Response) => {
  const { dateFrom, dateTo, limit, offset } = paginate(req);
  const countSql = `
    SELECT COUNT(*) AS total
    FROM loaner_assignments la
    WHERE la.start_date BETWEEN $1 AND $2`;
  const itemsSql = `
    SELECT
      la.start_date::date AS date,
      v.plate,
      v.customer_name,
      lc.plate AS loaner_plate,
      COALESCE(
        (CASE WHEN la.status = 'returned' THEN la.end_date ELSE CURRENT_DATE END) - la.start_date, 0
      ) AS days_out,
      la.status
    FROM loaner_assignments la
    JOIN work_orders wo ON wo.id = la.work_order_id
    JOIN vehicles v     ON v.id  = wo.vehicle_id
    JOIN loaner_cars lc ON lc.id = la.loaner_car_id
    WHERE la.start_date BETWEEN $1 AND $2
    ORDER BY la.start_date DESC
    LIMIT $3 OFFSET $4`;
  return runReport(res, countSql, itemsSql, [dateFrom, dateTo, limit, offset]);
});

// GET /api/reports/daily-maintenance
router.get('/daily-maintenance', async (req: AuthRequest, res: Response) => {
  const { dateFrom, dateTo, limit, offset } = paginate(req);
  const countSql = `
    SELECT COUNT(*) AS total
    FROM work_orders wo
    WHERE wo.deleted_at IS NULL AND wo.created_at::date BETWEEN $1 AND $2`;
  const itemsSql = `
    SELECT
      wo.created_at AS date,
      wo.wo_number,
      v.plate,
      sc.name_th AS center_name,
      wo.service_type,
      wo.status
    FROM work_orders wo
    JOIN vehicles v ON v.id = wo.vehicle_id
    LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
    WHERE wo.deleted_at IS NULL AND wo.created_at::date BETWEEN $1 AND $2
    ORDER BY wo.created_at DESC
    LIMIT $3 OFFSET $4`;
  return runReport(res, countSql, itemsSql, [dateFrom, dateTo, limit, offset]);
});

// GET /api/reports/repair-status
router.get('/repair-status', async (req: AuthRequest, res: Response) => {
  const { dateFrom, dateTo, limit, offset } = paginate(req);
  const countSql = `
    SELECT COUNT(*) AS total
    FROM work_orders wo
    WHERE wo.deleted_at IS NULL AND wo.created_at::date BETWEEN $1 AND $2`;
  const itemsSql = `
    SELECT
      wo.wo_number,
      v.plate,
      v.customer_name,
      sc.name_th AS center_name,
      wo.status,
      wo.updated_at
    FROM work_orders wo
    JOIN vehicles v ON v.id = wo.vehicle_id
    LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
    WHERE wo.deleted_at IS NULL AND wo.created_at::date BETWEEN $1 AND $2
    ORDER BY wo.updated_at DESC
    LIMIT $3 OFFSET $4`;
  return runReport(res, countSql, itemsSql, [dateFrom, dateTo, limit, offset]);
});

// GET /api/reports/customer-notification
router.get('/customer-notification', async (req: AuthRequest, res: Response) => {
  const { dateFrom, dateTo, limit, offset } = paginate(req);
  const countSql = `
    SELECT COUNT(*) AS total
    FROM notifications n
    WHERE n.created_at::date BETWEEN $1 AND $2`;
  const itemsSql = `
    SELECT
      n.created_at AS sent_at,
      n.entity_id  AS entity_id,
      u.full_name  AS customer_name,
      n.event_type AS channel,
      n.title      AS message_type,
      CASE WHEN n.read_at IS NOT NULL THEN 'read' ELSE 'unread' END AS status
    FROM notifications n
    JOIN users u ON u.id = n.user_id
    WHERE n.created_at::date BETWEEN $1 AND $2
    ORDER BY n.created_at DESC
    LIMIT $3 OFFSET $4`;
  return runReport(res, countSql, itemsSql, [dateFrom, dateTo, limit, offset]);
});

// GET /api/reports/reject-qt
router.get('/reject-qt', async (req: AuthRequest, res: Response) => {
  const { dateFrom, dateTo, limit, offset } = paginate(req);
  const countSql = `
    SELECT COUNT(*) AS total
    FROM quotations q
    WHERE q.deleted_at IS NULL AND q.status = 'rejected'
      AND q.created_at::date BETWEEN $1 AND $2`;
  const itemsSql = `
    SELECT
      q.created_at,
      wo.wo_number,
      v.plate,
      sc.name_th AS center_name,
      q.grand_total,
      q.rejection_reason
    FROM quotations q
    JOIN work_orders wo ON wo.id = q.work_order_id
    JOIN vehicles v     ON v.id  = wo.vehicle_id
    JOIN service_centers sc ON sc.id = q.service_center_id
    WHERE q.deleted_at IS NULL AND q.status = 'rejected'
      AND q.created_at::date BETWEEN $1 AND $2
    ORDER BY q.created_at DESC
    LIMIT $3 OFFSET $4`;
  return runReport(res, countSql, itemsSql, [dateFrom, dateTo, limit, offset]);
});

// GET /api/reports/qt-over-5k
router.get('/qt-over-5k', async (req: AuthRequest, res: Response) => {
  const { dateFrom, dateTo, limit, offset } = paginate(req);
  const countSql = `
    SELECT COUNT(*) AS total
    FROM quotations q
    WHERE q.deleted_at IS NULL AND q.grand_total > 5000
      AND q.created_at::date BETWEEN $1 AND $2`;
  const itemsSql = `
    SELECT
      q.created_at,
      wo.wo_number,
      v.plate,
      sc.name_th AS center_name,
      q.grand_total,
      q.status
    FROM quotations q
    JOIN work_orders wo ON wo.id = q.work_order_id
    JOIN vehicles v     ON v.id  = wo.vehicle_id
    JOIN service_centers sc ON sc.id = q.service_center_id
    WHERE q.deleted_at IS NULL AND q.grand_total > 5000
      AND q.created_at::date BETWEEN $1 AND $2
    ORDER BY q.grand_total DESC
    LIMIT $3 OFFSET $4`;
  return runReport(res, countSql, itemsSql, [dateFrom, dateTo, limit, offset]);
});

export default router;
