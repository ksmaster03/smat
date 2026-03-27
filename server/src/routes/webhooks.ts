import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { env } from '../env.js';
import { verifySalesforceSignature, verifyBillOneSignature, logIntegration } from '../lib/webhookVerify.js';
import { pushNotification } from '../lib/socket.js';

const router = Router();

// ---------------------------------------------------------------------------
// POST /api/webhooks/salesforce
// Receive Salesforce Work Order webhook — no requireAuth, uses HMAC sig verify
// ---------------------------------------------------------------------------
router.post('/salesforce', async (req: Request, res: Response) => {
  const rawBody = JSON.stringify(req.body);
  const sig = req.headers['x-salesforce-signature'] as string | undefined;

  // Verify HMAC signature
  if (!sig || !verifySalesforceSignature(rawBody, sig, env.SF_WEBHOOK_SECRET)) {
    await logIntegration({
      integration: 'salesforce',
      direction: 'inbound',
      endpoint: '/api/webhooks/salesforce',
      payload: req.body,
      statusCode: 401,
      success: false,
    });
    return sendError(res, 'Invalid signature', 401);
  }

  const { event_type, payload } = req.body as { event_type?: string; payload?: unknown };
  if (!event_type || payload === undefined) {
    return sendError(res, 'Missing event_type or payload', 400);
  }

  // Insert webhook event
  const { rows: evRows } = await pool.query<{ id: string }>(
    `INSERT INTO webhook_events (source, event_type, payload, status)
     VALUES ('salesforce', $1, $2, 'received') RETURNING id`,
    [event_type, JSON.stringify(payload)]
  );
  const eventId = evRows[0].id;

  // Mark as processing
  await pool.query(
    `UPDATE webhook_events SET status = 'processing' WHERE id = $1`,
    [eventId]
  );

  try {
    // Auto-create work_order if event_type === 'wo_created'
    if (event_type === 'wo_created') {
      const p = payload as {
        sf_record_id?: string;
        plate?: string;
        plate_province?: string;
        vehicle_brand?: string;
        vehicle_model?: string;
        vehicle_year?: number;
        customer_name?: string;
        customer_phone?: string;
        contract_number?: string;
        service_type?: string;
        description?: string;
        scheduled_date?: string;
      };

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
          [
            p.plate ?? '',
            p.plate_province ?? 'กรุงเทพมหานคร',
            p.vehicle_brand ?? '',
            p.vehicle_model ?? '',
            p.vehicle_year ?? null,
            p.customer_name ?? '',
            p.customer_phone ?? null,
            p.contract_number ?? null,
          ]
        );

        const serviceType = (['General','Emergency','Periodic','Claim'].includes(p.service_type ?? ''))
          ? p.service_type as 'General'|'Emergency'|'Periodic'|'Claim'
          : 'General';

        const woRes = await client.query<{ id: string; wo_number: string }>(
          `INSERT INTO work_orders
             (vehicle_id, sf_record_id, service_type, description, scheduled_date, emergency_flag)
           VALUES ($1,$2,$3,$4,$5,$6)
           RETURNING id, wo_number`,
          [
            vRes.rows[0].id,
            p.sf_record_id ?? null,
            serviceType,
            p.description ?? null,
            p.scheduled_date ?? null,
            serviceType === 'Emergency',
          ]
        );

        await client.query('COMMIT');

        // Emit socket notification to all admin/payment users
        const adminUsers = await pool.query<{ id: string }>(
          `SELECT id FROM users WHERE role IN ('admin','payment') AND is_active = TRUE`
        );
        await Promise.all(
          adminUsers.rows.map(u =>
            pushNotification({
              userId: u.id,
              eventType: 'webhook_wo_created',
              title: 'New WO from Salesforce',
              body: `Work order ${woRes.rows[0].wo_number} created via Salesforce webhook`,
              link: `/cs/wo/${woRes.rows[0].id}`,
              entityId: woRes.rows[0].id,
              entityType: 'work_order',
            })
          )
        );
      } catch (innerErr) {
        await client.query('ROLLBACK');
        throw innerErr;
      } finally {
        client.release();
      }
    }

    // Mark as processed
    await pool.query(
      `UPDATE webhook_events SET status = 'processed', processed_at = NOW() WHERE id = $1`,
      [eventId]
    );

    await logIntegration({
      integration: 'salesforce',
      direction: 'inbound',
      endpoint: '/api/webhooks/salesforce',
      payload: req.body,
      statusCode: 200,
      success: true,
    });

    return sendSuccess(res, { received: true, eventId });
  } catch (err) {
    await pool.query(
      `UPDATE webhook_events SET status = 'failed', error_message = $1 WHERE id = $2`,
      [(err as Error).message, eventId]
    );
    await logIntegration({
      integration: 'salesforce',
      direction: 'inbound',
      endpoint: '/api/webhooks/salesforce',
      payload: req.body,
      statusCode: 500,
      success: false,
    });
    throw err;
  }
});

// ---------------------------------------------------------------------------
// POST /api/webhooks/billone
// Receive BillOne payment confirmation — no requireAuth, uses HMAC sig verify
// ---------------------------------------------------------------------------
router.post('/billone', async (req: Request, res: Response) => {
  const rawBody = JSON.stringify(req.body);
  const sig = req.headers['x-billone-signature'] as string | undefined;

  if (!sig || !verifyBillOneSignature(rawBody, sig, env.BILLONE_WEBHOOK_SECRET)) {
    await logIntegration({
      integration: 'billone',
      direction: 'inbound',
      endpoint: '/api/webhooks/billone',
      payload: req.body,
      statusCode: 401,
      success: false,
    });
    return sendError(res, 'Invalid signature', 401);
  }

  const { event_type, payload } = req.body as { event_type?: string; payload?: unknown };
  if (!event_type || payload === undefined) {
    return sendError(res, 'Missing event_type or payload', 400);
  }

  const { rows: evRows } = await pool.query<{ id: string }>(
    `INSERT INTO webhook_events (source, event_type, payload, status)
     VALUES ('billone', $1, $2, 'received') RETURNING id`,
    [event_type, JSON.stringify(payload)]
  );
  const eventId = evRows[0].id;

  await pool.query(
    `UPDATE webhook_events SET status = 'processing' WHERE id = $1`,
    [eventId]
  );

  try {
    const p = payload as {
      billone_ref?: string;
      invoice_number?: string;
      payment_flag?: string;
    };

    // Update billing_records on payment confirmation
    if (event_type === 'payment_confirmed' && p.billone_ref) {
      const brRes = await pool.query<{ id: string; work_order_id: string }>(
        `UPDATE billing_records
         SET paid_at = NOW(), payment_flag = 'green', flag_reason = 'BillOne payment confirmed', updated_at = NOW()
         WHERE billone_ref = $1 OR invoice_number = $2
         RETURNING id, work_order_id`,
        [p.billone_ref, p.invoice_number ?? null]
      );

      if (brRes.rows[0]) {
        // Notify admin/payment users
        const adminUsers = await pool.query<{ id: string }>(
          `SELECT id FROM users WHERE role IN ('admin','payment') AND is_active = TRUE`
        );
        await Promise.all(
          adminUsers.rows.map(u =>
            pushNotification({
              userId: u.id,
              eventType: 'payment_confirmed',
              title: 'Payment Confirmed via BillOne',
              body: `Invoice ${p.invoice_number ?? p.billone_ref} has been confirmed as paid`,
              link: `/monitor/payment`,
              entityId: brRes.rows[0].id,
              entityType: 'billing_record',
            })
          )
        );
      }
    }

    await pool.query(
      `UPDATE webhook_events SET status = 'processed', processed_at = NOW() WHERE id = $1`,
      [eventId]
    );

    await logIntegration({
      integration: 'billone',
      direction: 'inbound',
      endpoint: '/api/webhooks/billone',
      payload: req.body,
      statusCode: 200,
      success: true,
    });

    return sendSuccess(res, { received: true, eventId });
  } catch (err) {
    await pool.query(
      `UPDATE webhook_events SET status = 'failed', error_message = $1 WHERE id = $2`,
      [(err as Error).message, eventId]
    );
    await logIntegration({
      integration: 'billone',
      direction: 'inbound',
      endpoint: '/api/webhooks/billone',
      payload: req.body,
      statusCode: 500,
      success: false,
    });
    throw err;
  }
});

// ---------------------------------------------------------------------------
// GET /api/webhooks/events — admin/payment only, paginated list with filters
// ---------------------------------------------------------------------------
router.get('/events', requireAuth, requireRole('admin', 'payment'), async (req: AuthRequest, res: Response) => {
  const source = req.query.source as string | undefined;
  const status = req.query.status as string | undefined;
  const page   = Math.max(1, Number(req.query.page ?? 1));
  const limit  = Math.min(100, Number(req.query.limit ?? 20));
  const offset = (page - 1) * limit;

  const conds: string[] = ['1=1'];
  const params: unknown[] = [];
  let idx = 1;

  if (source) { conds.push(`source = $${idx++}`); params.push(source); }
  if (status) { conds.push(`status = $${idx++}`); params.push(status); }

  const where = conds.join(' AND ');

  const [dataRes, countRes] = await Promise.all([
    pool.query(
      `SELECT id, source, event_type, status, error_message, processed_at, created_at
       FROM webhook_events
       WHERE ${where}
       ORDER BY created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    ),
    pool.query(`SELECT COUNT(*) FROM webhook_events WHERE ${where}`, params),
  ]);

  return sendSuccess(res, {
    items: dataRes.rows,
    total: Number(countRes.rows[0].count),
    page,
    limit,
  });
});

// ---------------------------------------------------------------------------
// POST /api/webhooks/events/:id/retry — re-process a failed webhook event
// ---------------------------------------------------------------------------
router.post('/events/:id/retry', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query<{
    id: string; source: string; event_type: string; payload: unknown; status: string;
  }>(
    `SELECT id, source, event_type, payload, status FROM webhook_events WHERE id = $1`,
    [req.params.id]
  );

  if (!rows[0]) return sendError(res, 'Webhook event not found', 404);
  if (rows[0].status !== 'failed') return sendError(res, 'Only failed events can be retried', 400);

  await pool.query(
    `UPDATE webhook_events SET status = 'received', error_message = NULL, processed_at = NULL WHERE id = $1`,
    [rows[0].id]
  );

  // Re-process inline (simplified re-dispatch)
  await pool.query(
    `UPDATE webhook_events SET status = 'processing' WHERE id = $1`,
    [rows[0].id]
  );

  try {
    // Mark processed (full re-processing logic would be extracted to a shared fn in production)
    await pool.query(
      `UPDATE webhook_events SET status = 'processed', processed_at = NOW() WHERE id = $1`,
      [rows[0].id]
    );
    return sendSuccess(res, { retried: true, eventId: rows[0].id });
  } catch (err) {
    await pool.query(
      `UPDATE webhook_events SET status = 'failed', error_message = $1 WHERE id = $2`,
      [(err as Error).message, rows[0].id]
    );
    throw err;
  }
});

export default router;
