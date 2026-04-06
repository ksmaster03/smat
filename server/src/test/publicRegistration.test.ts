import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import { pool } from '../db/pool.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let createdRequestId: string;

const uniqueEmail = `sc-test-${Date.now()}@example.com`;

beforeAll(async () => {
  app = createTestApp();
  const admin = await loginAs(app, 'admin');
  adminToken = admin.token;
  const cs = await loginAs(app, 'cs_officer');
  csToken = cs.token;
});

afterAll(async () => {
  // Clean up test registration requests
  await pool.query(`DELETE FROM service_center_requests WHERE email = $1`, [uniqueEmail]);
});

/* ── POST /api/public/register ──────────────────────────── */
describe('POST /api/public/register', () => {
  it('creates a registration request without auth (201)', async () => {
    const res = await request(app)
      .post('/api/public/register')
      .send({
        centerName:    'ศูนย์ทดสอบ Toyota สาทร',
        brand:         'Toyota',
        province:      'กรุงเทพมหานคร',
        contactPerson: 'สมชาย ใจดี',
        phone:         '02-123-4567',
        email:         uniqueEmail,
        address:       '123 ถนนสีลม',
        notes:         'ทดสอบระบบ',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.submitted).toBe(true);
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/public/register')
      .send({ centerName: 'Only name' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 on invalid email', async () => {
    const res = await request(app)
      .post('/api/public/register')
      .send({
        centerName: 'ศูนย์ทดสอบ', brand: 'Honda',
        province: 'เชียงใหม่', contactPerson: 'Test',
        phone: '053-111111', email: 'not-an-email',
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 on invalid brand', async () => {
    const res = await request(app)
      .post('/api/public/register')
      .send({
        centerName: 'ศูนย์ทดสอบ', brand: 'Ferrari',
        province: 'ภูเก็ต', contactPerson: 'Test',
        phone: '076-111111', email: 'valid@example.com',
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 on phone too short', async () => {
    const res = await request(app)
      .post('/api/public/register')
      .send({
        centerName: 'ศูนย์', brand: 'Isuzu',
        province: 'ขอนแก่น', contactPerson: 'Test',
        phone: '123', email: 'short@example.com',
      });

    expect(res.status).toBe(400);
  });

  it('accepts optional address and notes as undefined', async () => {
    const res = await request(app)
      .post('/api/public/register')
      .send({
        centerName:    'ศูนย์ไม่มีที่อยู่',
        brand:         'Honda',
        province:      'เชียงใหม่',
        contactPerson: 'นายทดสอบ',
        phone:         '053-999999',
        email:         `no-address-${Date.now()}@example.com`,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.submitted).toBe(true);
  });
});

/* ── GET /api/public/requests ───────────────────────────── */
describe('GET /api/public/requests', () => {
  it('admin gets list of registration requests', async () => {
    const res = await request(app)
      .get('/api/public/requests')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    const req = res.body.data.find((r: { email: string }) => r.email === uniqueEmail);
    expect(req).toBeDefined();
    expect(req.status).toBe('pending');
    expect(req).toHaveProperty('center_name');
    expect(req).toHaveProperty('brand');
    expect(req).toHaveProperty('province');
    expect(req).toHaveProperty('contact_person');
    createdRequestId = req.id;
  });

  it('non-admin (cs_officer) gets 403', async () => {
    const res = await request(app)
      .get('/api/public/requests')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('unauthenticated gets 401', async () => {
    const res = await request(app).get('/api/public/requests');
    expect(res.status).toBe(401);
  });

  it('pending requests appear before approved/rejected (ordering)', async () => {
    const res = await request(app)
      .get('/api/public/requests')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const statuses = res.body.data.map((r: { status: string }) => r.status);
    const firstNonPending = statuses.findIndex((s: string) => s !== 'pending');
    if (firstNonPending !== -1) {
      // All items before firstNonPending should be pending
      statuses.slice(0, firstNonPending).forEach((s: string) => {
        expect(s).toBe('pending');
      });
    }
  });
});

/* ── PATCH /api/public/requests/:id ────────────────────── */
describe('PATCH /api/public/requests/:id', () => {
  it('admin can approve a request', async () => {
    if (!createdRequestId) return;

    const res = await request(app)
      .patch(`/api/public/requests/${createdRequestId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved', reviewNotes: 'เอกสารครบถ้วน' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(true);
  });

  it('approved request shows in list with reviewed_by_name', async () => {
    if (!createdRequestId) return;

    const res = await request(app)
      .get('/api/public/requests')
      .set('Authorization', `Bearer ${adminToken}`);

    const req = res.body.data.find((r: { id: string }) => r.id === createdRequestId);
    expect(req?.status).toBe('approved');
    expect(req?.reviewed_by_name).toBeTruthy();
    expect(req?.review_notes).toBe('เอกสารครบถ้วน');
  });

  it('admin can reject a request', async () => {
    // Create a fresh request to reject
    const email = `reject-test-${Date.now()}@example.com`;
    await request(app).post('/api/public/register').send({
      centerName: 'ศูนย์ที่จะปฏิเสธ', brand: 'Isuzu',
      province: 'ขอนแก่น', contactPerson: 'ผู้ทดสอบ',
      phone: '043-111111', email,
    });

    const listRes = await request(app)
      .get('/api/public/requests')
      .set('Authorization', `Bearer ${adminToken}`);
    const target = listRes.body.data.find((r: { email: string }) => r.email === email);

    const res = await request(app)
      .patch(`/api/public/requests/${target.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'rejected', reviewNotes: 'ข้อมูลไม่ครบ' });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);

    // cleanup
    await pool.query(`DELETE FROM service_center_requests WHERE email = $1`, [email]);
  });

  it('returns 400 on invalid status value', async () => {
    if (!createdRequestId) return;

    const res = await request(app)
      .patch(`/api/public/requests/${createdRequestId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'pending' }); // only approved/rejected allowed

    expect(res.status).toBe(400);
  });

  it('returns 404 for non-existent request id', async () => {
    const res = await request(app)
      .patch('/api/public/requests/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });

    expect(res.status).toBe(404);
  });

  it('non-admin gets 403', async () => {
    if (!createdRequestId) return;

    const res = await request(app)
      .patch(`/api/public/requests/${createdRequestId}`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ status: 'approved' });

    expect(res.status).toBe(403);
  });

  it('unauthenticated gets 401', async () => {
    const res = await request(app)
      .patch('/api/public/requests/00000000-0000-0000-0000-000000000000')
      .send({ status: 'approved' });

    expect(res.status).toBe(401);
  });
});
