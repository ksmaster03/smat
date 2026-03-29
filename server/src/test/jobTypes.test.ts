import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let scToken: string;
let createdId: string;

beforeAll(async () => {
  app = createTestApp();
  adminToken  = (await loginAs(app, 'admin')).token;
  csToken     = (await loginAs(app, 'cs_officer')).token;
  scToken     = (await loginAs(app, 'service_center')).token;
});

describe('GET /api/job-types', () => {
  it('admin can list job types', async () => {
    const res = await request(app)
      .get('/api/job-types')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('cs_officer can list job types', async () => {
    const res = await request(app)
      .get('/api/job-types')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
  });

  it('service_center can list job types', async () => {
    const res = await request(app)
      .get('/api/job-types')
      .set('Authorization', `Bearer ${scToken}`);

    expect(res.status).toBe(200);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/job-types');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/job-types', () => {
  it('admin can create a job type', async () => {
    const res = await request(app)
      .post('/api/job-types')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code:       'JT-TEST-01',
        nameTh:     'ทดสอบประเภทงาน',
        nameEn:     'Test Job Type',
        category:   'General',
        requiresQt: 'always',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    createdId = res.body.data.id;
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/job-types')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nameTh: 'ไม่มีรหัส' });  // missing code and category

    expect(res.status).toBe(400);
  });

  it('cs_officer cannot create job types (403)', async () => {
    const res = await request(app)
      .post('/api/job-types')
      .set('Authorization', `Bearer ${csToken}`)
      .send({ code: 'JT-X', nameTh: 'ทดสอบ', category: 'General', requiresQt: 'never' });

    expect(res.status).toBe(403);
  });

  it('service_center cannot create job types (403)', async () => {
    const res = await request(app)
      .post('/api/job-types')
      .set('Authorization', `Bearer ${scToken}`)
      .send({ code: 'JT-Y', nameTh: 'ทดสอบ', category: 'General', requiresQt: 'never' });

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/job-types/:id', () => {
  it('admin can toggle job type active status', async () => {
    if (!createdId) return;

    const res = await request(app)
      .patch(`/api/job-types/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns 404 for non-existent job type', async () => {
    const res = await request(app)
      .patch('/api/job-types/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });

    expect(res.status).toBe(404);
  });

  it('cs_officer cannot toggle job type (403)', async () => {
    if (!createdId) return;

    const res = await request(app)
      .patch(`/api/job-types/${createdId}`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ isActive: true });

    expect(res.status).toBe(403);
  });
});
