import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let csToken: string;
let adminToken: string;
let inspectorToken: string;
let createdWoId: string;
let createdWoNumber: string;

beforeAll(async () => {
  app = createTestApp();
  const csLogin = await loginAs(app, 'cs_officer');
  csToken = csLogin.token;
  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const inspLogin = await loginAs(app, 'inspector');
  inspectorToken = inspLogin.token;
});

describe('POST /api/work-orders', () => {
  it('cs_officer can create a work order', async () => {
    const res = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${csToken}`)
      .send({
        plate: 'กก 1234',
        plateProvince: 'กรุงเทพมหานคร',
        vehicleBrand: 'Toyota',
        vehicleModel: 'Camry',
        vehicleYear: 2022,
        customerName: 'นายทดสอบ ระบบ',
        customerPhone: '0812345678',
        serviceType: 'General',
        description: 'ตรวจเช็คระยะ',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.wo_number).toBeDefined();
    createdWoId = res.body.data.id;
    createdWoNumber = res.body.data.wo_number;
  });

  it('admin can create a work order', async () => {
    const res = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        plate: 'ขข 5678',
        plateProvince: 'กรุงเทพมหานคร',
        vehicleBrand: 'Honda',
        vehicleModel: 'Civic',
        customerName: 'นางสาวทดสอบ',
        serviceType: 'Emergency',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('inspector cannot create a work order (403)', async () => {
    const res = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${inspectorToken}`)
      .send({
        plate: 'คค 9999',
        vehicleBrand: 'Mazda',
        vehicleModel: 'CX-5',
        customerName: 'Test Customer',
        serviceType: 'General',
      });

    expect(res.status).toBe(403);
  });

  it('returns 400 on missing required fields', async () => {
    const res = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${csToken}`)
      .send({ plate: 'งง 0001' }); // missing brand, model, customer, serviceType

    expect(res.status).toBe(400);
  });

  it('unauthenticated request returns 401', async () => {
    const res = await request(app)
      .post('/api/work-orders')
      .send({ plate: 'จจ 1111' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/work-orders', () => {
  it('cs_officer can list work orders', async () => {
    const res = await request(app)
      .get('/api/work-orders')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toBeDefined();
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.total).toBeDefined();
    expect(res.body.data.page).toBe(1);
  });

  it('inspector can list work orders', async () => {
    const res = await request(app)
      .get('/api/work-orders')
      .set('Authorization', `Bearer ${inspectorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('supports pagination params', async () => {
    const res = await request(app)
      .get('/api/work-orders?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Number(res.body.data.limit)).toBe(5);
    expect(Number(res.body.data.page)).toBe(1);
  });

  it('supports status filter', async () => {
    const res = await request(app)
      .get('/api/work-orders?status=Scheduled')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const items: { status: string }[] = res.body.data.items;
    items.forEach((item) => {
      expect(item.status).toBe('Scheduled');
    });
  });

  it('unauthenticated returns 401', async () => {
    const res = await request(app).get('/api/work-orders');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/work-orders/:id', () => {
  it('returns work order detail by id', async () => {
    if (!createdWoId) return;

    const res = await request(app)
      .get(`/api/work-orders/${createdWoId}`)
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(createdWoId);
    expect(res.body.data.wo_number).toBe(createdWoNumber);
  });

  it('returns 404 for non-existent WO', async () => {
    const res = await request(app)
      .get('/api/work-orders/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/work-orders/:id/status', () => {
  it('cs_officer can set status to Scheduled', async () => {
    if (!createdWoId) return;

    const res = await request(app)
      .patch(`/api/work-orders/${createdWoId}/status`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ status: 'Scheduled' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('Scheduled');
  });

  it('cs_officer can transition to In Service', async () => {
    if (!createdWoId) return;

    const res = await request(app)
      .patch(`/api/work-orders/${createdWoId}/status`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ status: 'In Service' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('In Service');
  });

  it('cs_officer cannot set status to Closed (403)', async () => {
    if (!createdWoId) return;

    const res = await request(app)
      .patch(`/api/work-orders/${createdWoId}/status`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ status: 'Closed' });

    expect(res.status).toBe(403);
  });

  it('admin can set any status', async () => {
    if (!createdWoId) return;

    const res = await request(app)
      .patch(`/api/work-orders/${createdWoId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Closed' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Closed');
  });

  it('returns 400 on invalid status value', async () => {
    if (!createdWoId) return;

    const res = await request(app)
      .patch(`/api/work-orders/${createdWoId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'InvalidStatus' });

    expect(res.status).toBe(400);
  });
});
