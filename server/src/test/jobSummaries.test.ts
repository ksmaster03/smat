import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import { pool } from '../db/pool.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let paymentToken: string;
let scToken: string;
let workOrderId: string;
let quotationId: string;
let jobSummaryId: string;

beforeAll(async () => {
  app = createTestApp();

  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const payLogin = await loginAs(app, 'payment');
  paymentToken = payLogin.token;
  const scLogin = await loginAs(app, 'service_center');
  scToken = scLogin.token;

  // Get an existing service center
  const scRes = await pool.query<{ id: string }>('SELECT id FROM service_centers LIMIT 1');
  const serviceCenterId = scRes.rows[0]?.id;

  // Create a work order with service center
  const woRes = await request(app)
    .post('/api/work-orders')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      plate: 'งง 0003',
      plateProvince: 'กรุงเทพมหานคร',
      vehicleBrand: 'Toyota',
      vehicleModel: 'Fortuner',
      customerName: 'Job Summary Test Customer',
      serviceType: 'General',
      serviceCenterId,
    });

  if (woRes.status !== 201) {
    throw new Error(`WO creation failed: ${JSON.stringify(woRes.body)}`);
  }
  workOrderId = woRes.body.data.id;

  // Create and approve a quotation
  const qtRes = await request(app)
    .post('/api/quotations')
    .set('Authorization', `Bearer ${scToken}`)
    .send({
      workOrderId,
      items: [
        { description: 'เปลี่ยนไส้กรองอากาศ', quantity: 1, unitPrice: 350 },
        { description: 'เปลี่ยนน้ำมันเครื่อง', quantity: 1, unitPrice: 650 },
      ],
    });

  if (qtRes.status !== 201) {
    throw new Error(`Quotation creation failed: ${JSON.stringify(qtRes.body)}`);
  }
  quotationId = qtRes.body.data.id;

  // Approve the quotation as inspector
  const inspLogin = await loginAs(app, 'inspector');
  await request(app)
    .patch(`/api/quotations/${quotationId}/review`)
    .set('Authorization', `Bearer ${inspLogin.token}`)
    .send({ action: 'approved' });
});

describe('POST /api/job-summaries', () => {
  it('service_center can create a job summary from approved quotation', async () => {
    const res = await request(app)
      .post('/api/job-summaries')
      .set('Authorization', `Bearer ${scToken}`)
      .send({
        workOrderId,
        quotationId,
        mileageAtFinish: 45000,
        serviceDate: '2026-03-27',
        extraItems: [],
        notes: 'งานเสร็จเรียบร้อย',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.grandTotal).toBeDefined();
    expect(res.body.data.hasRedFlag).toBe(false);
    jobSummaryId = res.body.data.id;
  });

  it('returns 409 on duplicate (same WO already has summary)', async () => {
    const res = await request(app)
      .post('/api/job-summaries')
      .set('Authorization', `Bearer ${scToken}`)
      .send({
        workOrderId,
        quotationId,
        serviceDate: '2026-03-27',
        extraItems: [],
      });

    expect(res.status).toBe(409);
  });

  it('returns 404 when quotation does not exist', async () => {
    const res = await request(app)
      .post('/api/job-summaries')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        workOrderId,
        quotationId: '00000000-0000-0000-0000-000000000000',
        serviceDate: '2026-03-27',
        extraItems: [],
      });

    expect(res.status).toBe(404);
  });

  it('inspector cannot create job summary (403)', async () => {
    const inspLogin = await loginAs(app, 'inspector');
    const res = await request(app)
      .post('/api/job-summaries')
      .set('Authorization', `Bearer ${inspLogin.token}`)
      .send({
        workOrderId,
        quotationId,
        serviceDate: '2026-03-27',
        extraItems: [],
      });

    expect(res.status).toBe(403);
  });
});

describe('GET /api/job-summaries', () => {
  it('payment user can list job summaries', async () => {
    const res = await request(app)
      .get('/api/job-summaries')
      .set('Authorization', `Bearer ${paymentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('admin can list job summaries', async () => {
    const res = await request(app)
      .get('/api/job-summaries')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('can get job summary by WO id', async () => {
    const res = await request(app)
      .get(`/api/job-summaries/by-wo/${workOrderId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).not.toBeNull();
    expect(res.body.data.work_order_id).toBe(workOrderId);
  });
});

describe('PATCH /api/job-summaries/:id/payment', () => {
  it('payment user can update payment status', async () => {
    if (!jobSummaryId) return;

    const res = await request(app)
      .patch(`/api/job-summaries/${jobSummaryId}/payment`)
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({ paymentStatus: 'partial', notes: 'ชำระบางส่วน' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(true);
  });

  it('completing payment closes the work order', async () => {
    if (!jobSummaryId) return;

    const res = await request(app)
      .patch(`/api/job-summaries/${jobSummaryId}/payment`)
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({ paymentStatus: 'complete' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify WO is now Closed
    const woRes = await request(app)
      .get(`/api/work-orders/${workOrderId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(woRes.body.data.status).toBe('Closed');
  });

  it('returns 400 on invalid payment status', async () => {
    if (!jobSummaryId) return;

    const res = await request(app)
      .patch(`/api/job-summaries/${jobSummaryId}/payment`)
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({ paymentStatus: 'invalid_status' });

    expect(res.status).toBe(400);
  });

  it('service_center cannot update payment status (403)', async () => {
    if (!jobSummaryId) return;

    const res = await request(app)
      .patch(`/api/job-summaries/${jobSummaryId}/payment`)
      .set('Authorization', `Bearer ${scToken}`)
      .send({ paymentStatus: 'complete' });

    expect(res.status).toBe(403);
  });

  it('returns 404 for non-existent summary', async () => {
    const res = await request(app)
      .patch('/api/job-summaries/00000000-0000-0000-0000-000000000000/payment')
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({ paymentStatus: 'complete' });

    expect(res.status).toBe(404);
  });
});
