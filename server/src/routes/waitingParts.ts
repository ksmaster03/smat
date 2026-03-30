import { Router, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// GET /api/waiting-parts — active waiting parts
router.get('/', async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT wp.*, wo.wo_number, v.plate, v.brand AS vehicle_brand,
       sc.name_th AS center_name, u.full_name AS reported_by_name
     FROM waiting_parts wp
     JOIN work_orders wo ON wo.id = wp.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = wo.service_center_id
     JOIN users u ON u.id = wp.reported_by
     WHERE wp.resolved_at IS NULL
     ORDER BY wp.waiting_since ASC`
  );
  return sendSuccess(res, rows);
});

const createSchema = z.object({
  workOrderId:      z.string().uuid(),
  partNumber:       z.string().optional(),
  partDescription:  z.string().min(1),
  waitingSince:     z.string(),
  expectedReceipt:  z.string().optional(),
  notes:            z.string().optional(),
});

// POST /api/waiting-parts
router.post('/', validate(createSchema), async (req: AuthRequest, res: Response) => {
  const d = req.body as z.infer<typeof createSchema>;
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO waiting_parts
       (work_order_id, reported_by, part_number, part_description, waiting_since, expected_receipt, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [d.workOrderId, req.user!.id, d.partNumber ?? null, d.partDescription,
     d.waitingSince, d.expectedReceipt ?? null, d.notes ?? null]
  );

  // Update WO status to Waiting Parts
  await pool.query(
    `UPDATE work_orders SET status='Waiting Parts', updated_at=NOW() WHERE id=$1`,
    [d.workOrderId]
  );

  return sendSuccess(res, { id: rows[0].id }, 201);
});

// PATCH /api/waiting-parts/:id/resolve
router.patch('/:id/resolve', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE waiting_parts SET resolved_at=NOW() WHERE id=$1 RETURNING id, work_order_id`,
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Record not found', 404);
  return sendSuccess(res, { resolved: true });
});

// PATCH /api/waiting-parts/:id/inspector-confirm  (inspector + admin)
router.patch('/:id/inspector-confirm', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `UPDATE waiting_parts
     SET inspector_confirmed_at = NOW(), inspector_id = $1
     WHERE id = $2 AND resolved_at IS NULL
     RETURNING id`,
    [req.user!.id, req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Record not found or already resolved', 404);
  return sendSuccess(res, { confirmed: true });
});

export default router;
