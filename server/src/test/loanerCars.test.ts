import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import { pool } from '../db/pool.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let scToken: string;
let loanerCarId: string;
let assignmentId: string;
let workOrderId: string;

beforeAll(async () => {
  app = createTestApp();
  adminToken = (await loginAs(app, 'admin')).token;
  csToken    = (await loginAs(app, 'cs_officer')).token;
  scToken    = (await loginAs(app, 'service_center')).token;

  // Create a work order to use in loaner tests
  const woRes = await request(app)
    .post('/api/work-orders')
    .set('Authorization', `Bearer ${csToken}`)
    .send({
      plate: 'ลน 9999',
      vehicleBrand: 'Toyota',
      vehicleModel: 'Vios',
      customerName: 'ลูกค้าทดสอบ Loaner',
      serviceType: 'General',
    });

  if (woRes.status === 201) workOrderId = woRes.body.data.id;
});

describe('GET /api/loaner-cars', () => {
  it('admin can list loaner cars', async () => {
    const res = await request(app)
      .get('/api/loaner-cars')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    if (res.body.data.length > 0) {
      loanerCarId = res.body.data.find((c: { is_available: boolean }) => c.is_available)?.id;
    }
  });

  it('cs_officer can list loaner cars', async () => {
    const res = await request(app)
      .get('/api/loaner-cars')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
  });

  it('service_center cannot list loaner cars (403)', async () => {
    const res = await request(app)
      .get('/api/loaner-cars')
      .set('Authorization', `Bearer ${scToken}`);

    expect(res.status).toBe(403);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/loaner-cars');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/loaner-cars/assignments', () => {
  it('admin can list assignments', async () => {
    const res = await request(app)
      .get('/api/loaner-cars/assignments')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('cs_officer can list assignments', async () => {
    const res = await request(app)
      .get('/api/loaner-cars/assignments')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
  });
});

describe('POST /api/loaner-cars/assign', () => {
  it('cs_officer can assign a loaner car', async () => {
    if (!loanerCarId || !workOrderId) return;

    const res = await request(app)
      .post('/api/loaner-cars/assign')
      .set('Authorization', `Bearer ${csToken}`)
      .send({
        workOrderId,
        loanerCarId,
        startDate: new Date().toISOString().slice(0, 10),
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    assignmentId = res.body.data.id;
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/loaner-cars/assign')
      .set('Authorization', `Bearer ${csToken}`)
      .send({ workOrderId: 'some-id' }); // missing loanerCarId and startDate

    expect(res.status).toBe(400);
  });

  it('returns 409 when loaner car is already assigned', async () => {
    if (!loanerCarId || !workOrderId) return;

    // Try to assign the same car again
    const res = await request(app)
      .post('/api/loaner-cars/assign')
      .set('Authorization', `Bearer ${csToken}`)
      .send({
        workOrderId,
        loanerCarId,
        startDate: new Date().toISOString().slice(0, 10),
      });

    expect(res.status).toBe(409);
  });

  it('service_center cannot assign loaner cars (403)', async () => {
    const res = await request(app)
      .post('/api/loaner-cars/assign')
      .set('Authorization', `Bearer ${scToken}`)
      .send({ workOrderId: 'x', loanerCarId: 'y', startDate: '2025-01-01' });

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/loaner-cars/assignments/:id/return', () => {
  it('cs_officer can return a loaner car', async () => {
    if (!assignmentId) return;

    const res = await request(app)
      .patch(`/api/loaner-cars/assignments/${assignmentId}/return`)
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns 404 for non-existent assignment', async () => {
    const res = await request(app)
      .patch('/api/loaner-cars/assignments/00000000-0000-0000-0000-000000000000/return')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(404);
  });

  it('returns 409 when assignment is already returned', async () => {
    if (!assignmentId) return;

    const res = await request(app)
      .patch(`/api/loaner-cars/assignments/${assignmentId}/return`)
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(409);
  });
});
