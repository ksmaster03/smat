import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import { pool } from '../db/pool.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let paymentToken: string;
let csToken: string;
let workOrderId: string;
let billingId: string;

const invoiceNumber = `BILL-TEST-${Date.now()}`;

beforeAll(async () => {
  app = createTestApp();

  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const payLogin = await loginAs(app, 'payment');
  paymentToken = payLogin.token;
  const csLogin = await loginAs(app, 'cs_officer');
  csToken = csLogin.token;

  // Get an existing service center
  const scRes = await pool.query<{ id: string }>('SELECT id FROM service_centers LIMIT 1');
  const serviceCenterId = scRes.rows[0]?.id;

  if (!serviceCenterId) {
    throw new Error('No service center found in DB for billing tests');
  }

  // Create a work order with service center for billing tests
  const woRes = await request(app)
    .post('/api/work-orders')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      plate: 'งง 0004',
      plateProvince: 'กรุงเทพมหานคร',
      vehicleBrand: 'Honda',
      vehicleModel: 'HR-V',
      customerName: 'Billing Test Customer',
      serviceType: 'General',
      serviceCenterId,
    });

  if (woRes.status !== 201) {
    throw new Error(`WO creation failed for billing: ${JSON.stringify(woRes.body)}`);
  }
  workOrderId = woRes.body.data.id;
});

describe('POST /api/billing', () => {
  it('payment user can create a billing record', async () => {
    const res = await request(app)
      .post('/api/billing')
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({
        workOrderId,
        invoiceNumber,
        billingDate: '2026-03-27',
        amountExclVat: 1000,
        vatAmount: 70,
        totalInclVat: 1070,
        notes: 'Billing test record',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.paymentFlag).toBeDefined();
    billingId = res.body.data.id;
  });

  it('returns 409 on duplicate invoice number', async () => {
    const res = await request(app)
      .post('/api/billing')
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({
        workOrderId,
        invoiceNumber, // same invoice number
        billingDate: '2026-03-27',
        amountExclVat: 500,
        vatAmount: 35,
        totalInclVat: 535,
      });

    expect(res.status).toBe(409);
  });

  it('returns 404 when work order does not exist', async () => {
    const res = await request(app)
      .post('/api/billing')
      .set('Authorization', `Bearer ${paymentToken}`)
      .send({
        workOrderId: '00000000-0000-0000-0000-000000000000',
        invoiceNumber: `INV-FAKE-${Date.now()}`,
        billingDate: '2026-03-27',
        amountExclVat: 100,
        vatAmount: 7,
        totalInclVat: 107,
      });

    expect(res.status).toBe(404);
  });

  it('inspector cannot create billing record (403)', async () => {
    const inspLogin = await loginAs(app, 'inspector');
    const res = await request(app)
      .post('/api/billing')
      .set('Authorization', `Bearer ${inspLogin.token}`)
      .send({
        workOrderId,
        invoiceNumber: `INV-INSP-${Date.now()}`,
        billingDate: '2026-03-27',
        amountExclVat: 100,
        vatAmount: 7,
        totalInclVat: 107,
      });

    expect(res.status).toBe(403);
  });
});

describe('GET /api/billing', () => {
  it('payment user can list billing records', async () => {
    const res = await request(app)
      .get('/api/billing')
      .set('Authorization', `Bearer ${paymentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('admin can list billing records', async () => {
    const res = await request(app)
      .get('/api/billing')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('cs_officer can list billing records', async () => {
    const res = await request(app)
      .get('/api/billing')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('supports flag filter', async () => {
    const res = await request(app)
      .get('/api/billing?flag=green')
      .set('Authorization', `Bearer ${paymentToken}`);

    expect(res.status).toBe(200);
    const items: { payment_flag: string }[] = res.body.data;
    items.forEach((item) => {
      expect(item.payment_flag).toBe('green');
    });
  });

  it('can get billing by work order id', async () => {
    const res = await request(app)
      .get(`/api/billing/by-wo/${workOrderId}`)
      .set('Authorization', `Bearer ${paymentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });
});

describe('PATCH /api/billing/:id/pay', () => {
  it('payment user can mark a billing record as paid', async () => {
    if (!billingId) return;

    const res = await request(app)
      .patch(`/api/billing/${billingId}/pay`)
      .set('Authorization', `Bearer ${paymentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.paid).toBe(true);
  });

  it('admin can mark a billing record as paid', async () => {
    // Create another billing record (need WO with service center)
    const scRes = await pool.query<{ id: string }>('SELECT id FROM service_centers LIMIT 1');
    const serviceCenterId = scRes.rows[0]?.id;

    const woRes = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        plate: 'งง 0005',
        vehicleBrand: 'Mazda',
        vehicleModel: 'CX-30',
        customerName: 'Pay Admin Test',
        serviceType: 'General',
        serviceCenterId,
      });
    const wId = woRes.body.data.id;

    const brRes = await request(app)
      .post('/api/billing')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        workOrderId: wId,
        invoiceNumber: `INV-ADMIN-PAY-${Date.now()}`,
        billingDate: '2026-03-27',
        amountExclVat: 200,
        vatAmount: 14,
        totalInclVat: 214,
      });
    const brId = brRes.body.data.id;

    const res = await request(app)
      .patch(`/api/billing/${brId}/pay`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.paid).toBe(true);
  });

  it('returns 404 for non-existent billing record', async () => {
    const res = await request(app)
      .patch('/api/billing/00000000-0000-0000-0000-000000000000/pay')
      .set('Authorization', `Bearer ${paymentToken}`);

    expect(res.status).toBe(404);
  });

  it('cs_officer cannot mark as paid (403)', async () => {
    if (!billingId) return;

    const res = await request(app)
      .patch(`/api/billing/${billingId}/pay`)
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
  });
});
