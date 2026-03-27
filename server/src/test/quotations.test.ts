import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import { pool } from '../db/pool.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let inspectorToken: string;
let scToken: string;
let workOrderId: string;
let quotationId: string;

beforeAll(async () => {
  app = createTestApp();

  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const inspLogin = await loginAs(app, 'inspector');
  inspectorToken = inspLogin.token;
  const scLogin = await loginAs(app, 'service_center');
  scToken = scLogin.token;

  // Get an existing service center for WO creation
  const scRes = await pool.query<{ id: string }>('SELECT id FROM service_centers LIMIT 1');
  const serviceCenterId = scRes.rows[0]?.id;

  // Create a work order to use in quotation tests
  const woRes = await request(app)
    .post('/api/work-orders')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      plate: 'คค 0001',
      plateProvince: 'กรุงเทพมหานคร',
      vehicleBrand: 'Toyota',
      vehicleModel: 'Yaris',
      customerName: 'ลูกค้าทดสอบ QT',
      serviceType: 'General',
      description: 'ซ่อมระบบเบรค',
      serviceCenterId,
    });

  if (woRes.status !== 201) {
    throw new Error(`Failed to create WO for quotation tests: ${JSON.stringify(woRes.body)}`);
  }
  workOrderId = woRes.body.data.id;
});

describe('POST /api/quotations', () => {
  it('service_center can submit a quotation', async () => {
    const res = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${scToken}`)
      .send({
        workOrderId,
        items: [
          {
            description: 'ผ้าเบรคหน้า',
            quantity: 2,
            unitPrice: 1500,
          },
          {
            description: 'น้ำมันเบรค',
            quantity: 1,
            unitPrice: 250,
          },
        ],
        aiConfidence: 87.5,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.grandTotal).toBeDefined();
    expect(typeof res.body.data.grandTotal).toBe('number');
    quotationId = res.body.data.id;
  });

  it('admin can submit a quotation', async () => {
    // Create a separate WO with service center for this test
    const scRes2 = await pool.query<{ id: string }>('SELECT id FROM service_centers LIMIT 1');
    const scId2 = scRes2.rows[0]?.id;

    const woRes = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        plate: 'งง 0002',
        vehicleBrand: 'Honda',
        vehicleModel: 'Jazz',
        customerName: 'Admin WO Customer',
        serviceType: 'Periodic',
        serviceCenterId: scId2,
      });

    const res = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        workOrderId: woRes.body.data.id,
        items: [{ description: 'เปลี่ยนน้ำมันเครื่อง', quantity: 1, unitPrice: 800 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('returns 404 when work order does not exist', async () => {
    const res = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${scToken}`)
      .send({
        workOrderId: '00000000-0000-0000-0000-000000000000',
        items: [{ description: 'Test part', quantity: 1, unitPrice: 100 }],
      });

    expect(res.status).toBe(404);
  });

  it('returns 400 when items array is empty', async () => {
    const res = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${scToken}`)
      .send({ workOrderId, items: [] });

    expect(res.status).toBe(400);
  });

  it('inspector cannot submit quotation (403)', async () => {
    const res = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${inspectorToken}`)
      .send({
        workOrderId,
        items: [{ description: 'Test', quantity: 1, unitPrice: 100 }],
      });

    expect(res.status).toBe(403);
  });
});

describe('GET /api/quotations', () => {
  it('returns quotations for a work order', async () => {
    const res = await request(app)
      .get(`/api/quotations?workOrderId=${workOrderId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    const qt = res.body.data[0];
    expect(qt.work_order_id).toBe(workOrderId);
  });

  it('returns 400 when workOrderId is missing', async () => {
    const res = await request(app)
      .get('/api/quotations')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
  });
});

describe('GET /api/quotations/queue', () => {
  it('inspector can see the approval queue', async () => {
    const res = await request(app)
      .get('/api/quotations/queue')
      .set('Authorization', `Bearer ${inspectorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('admin can see the approval queue', async () => {
    const res = await request(app)
      .get('/api/quotations/queue')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('service_center cannot access queue (403)', async () => {
    const res = await request(app)
      .get('/api/quotations/queue')
      .set('Authorization', `Bearer ${scToken}`);

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/quotations/:id/review', () => {
  it('inspector can approve a quotation', async () => {
    if (!quotationId) return;

    const res = await request(app)
      .patch(`/api/quotations/${quotationId}/review`)
      .set('Authorization', `Bearer ${inspectorToken}`)
      .send({ action: 'approved' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reviewed).toBe(true);
    expect(res.body.data.status).toBe('approved');
  });

  it('returns 409 when quotation is not in pending status', async () => {
    if (!quotationId) return;

    // Try to approve again (already approved)
    const res = await request(app)
      .patch(`/api/quotations/${quotationId}/review`)
      .set('Authorization', `Bearer ${inspectorToken}`)
      .send({ action: 'approved' });

    expect(res.status).toBe(409);
  });

  it('returns 404 for non-existent quotation', async () => {
    const res = await request(app)
      .patch('/api/quotations/00000000-0000-0000-0000-000000000000/review')
      .set('Authorization', `Bearer ${inspectorToken}`)
      .send({ action: 'approved' });

    expect(res.status).toBe(404);
  });

  it('service_center cannot review quotations (403)', async () => {
    const res = await request(app)
      .patch(`/api/quotations/${quotationId ?? '00000000-0000-0000-0000-000000000000'}/review`)
      .set('Authorization', `Bearer ${scToken}`)
      .send({ action: 'approved' });

    expect(res.status).toBe(403);
  });
});
