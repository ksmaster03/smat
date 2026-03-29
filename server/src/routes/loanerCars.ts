import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/loaner-cars  (admin + cs_officer; 403 for service_center)
router.get('/', requireRole('admin', 'cs_officer', 'inspector', 'payment'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT id, plate, brand, model, color, year, is_available, notes, created_at
     FROM loaner_cars
     ORDER BY plate`
  );
  return sendSuccess(res, rows);
});

// GET /api/loaner-cars/assignments
router.get('/assignments', requireRole('admin', 'cs_officer', 'inspector', 'payment'), async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT
       la.id, la.status, la.start_date, la.end_date,
       lc.plate AS loaner_plate,
       wo.wo_number,
       v.customer_name,
       COALESCE(
         (CASE WHEN la.status = 'returned' THEN la.end_date ELSE CURRENT_DATE END)::date - la.start_date, 0
       ) AS days_out
     FROM loaner_assignments la
     JOIN loaner_cars lc    ON lc.id = la.loaner_car_id
     JOIN work_orders wo    ON wo.id = la.work_order_id
     JOIN vehicles v        ON v.id  = wo.vehicle_id
     ORDER BY la.created_at DESC`
  );
  return sendSuccess(res, rows);
});

const assignSchema = z.object({
  workOrderId:  z.string().uuid(),
  loanerCarId:  z.string().uuid(),
  startDate:    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// POST /api/loaner-cars/assign
router.post('/assign', requireRole('admin', 'cs_officer'), validate(assignSchema), async (req: AuthRequest, res: Response) => {
  const { workOrderId, loanerCarId, startDate } = req.body as z.infer<typeof assignSchema>;

  // Check car is available
  const { rows: carRows } = await pool.query(
    'SELECT id, is_available FROM loaner_cars WHERE id = $1',
    [loanerCarId]
  );
  if (!carRows[0]) return sendError(res, 'Loaner car not found', 404);
  if (!carRows[0].is_available) return sendError(res, 'Loaner car is already assigned', 409);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO loaner_assignments (work_order_id, loaner_car_id, start_date, status)
       VALUES ($1, $2, $3, 'active') RETURNING id`,
      [workOrderId, loanerCarId, startDate]
    );
    await client.query(
      'UPDATE loaner_cars SET is_available = FALSE, updated_at = NOW() WHERE id = $1',
      [loanerCarId]
    );
    await client.query('COMMIT');
    return sendSuccess(res, { id: rows[0].id }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// PATCH /api/loaner-cars/assignments/:id/return
router.patch('/assignments/:id/return', requireRole('admin', 'cs_officer'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const { rows } = await pool.query(
    'SELECT id, loaner_car_id, status FROM loaner_assignments WHERE id = $1',
    [id]
  );
  if (!rows[0]) return sendError(res, 'Assignment not found', 404);
  if (rows[0].status === 'returned') return sendError(res, 'Already returned', 409);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE loaner_assignments SET status = 'returned', end_date = CURRENT_DATE, updated_at = NOW() WHERE id = $1`,
      [id]
    );
    await client.query(
      'UPDATE loaner_cars SET is_available = TRUE, updated_at = NOW() WHERE id = $1',
      [rows[0].loaner_car_id]
    );
    await client.query('COMMIT');
    return sendSuccess(res, { returned: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

export default router;
