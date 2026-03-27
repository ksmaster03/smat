import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let createdPartId: string;

const uniqueCode = `TEST-PART-${Date.now()}`;

beforeAll(async () => {
  app = createTestApp();
  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const csLogin = await loginAs(app, 'cs_officer');
  csToken = csLogin.token;
});

describe('POST /api/master-parts', () => {
  it('admin can create a master part', async () => {
    const res = await request(app)
      .post('/api/master-parts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: uniqueCode,
        nameTh: 'ผ้าเบรคทดสอบ',
        nameEn: 'Test Brake Pad',
        brand: 'Toyota',
        partType: 'OEM',
        priceMin: 500,
        priceMax: 2000,
        unit: 'ชุด',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    createdPartId = res.body.data.id;
  });

  it('returns 409 on duplicate code', async () => {
    const res = await request(app)
      .post('/api/master-parts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: uniqueCode, // same code
        nameTh: 'ซ้ำ',
        priceMax: 100,
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('non-admin cannot create master part (403)', async () => {
    const res = await request(app)
      .post('/api/master-parts')
      .set('Authorization', `Bearer ${csToken}`)
      .send({
        code: 'NOT-ALLOWED',
        nameTh: 'Forbidden Part',
        priceMax: 100,
      });

    expect(res.status).toBe(403);
  });

  it('returns 400 when required fields missing', async () => {
    const res = await request(app)
      .post('/api/master-parts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nameTh: 'Missing code and priceMax' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/master-parts', () => {
  it('authenticated user can list master parts', async () => {
    const res = await request(app)
      .get('/api/master-parts')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('admin can list master parts', async () => {
    const res = await request(app)
      .get('/api/master-parts')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('supports search query', async () => {
    const res = await request(app)
      .get('/api/master-parts?search=ผ้าเบรค')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('supports brand filter', async () => {
    const res = await request(app)
      .get('/api/master-parts?brand=Toyota')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const items: { brand: string }[] = res.body.data;
    items.forEach((item) => {
      expect(item.brand).toBe('Toyota');
    });
  });

  it('unauthenticated request returns 401', async () => {
    const res = await request(app).get('/api/master-parts');
    expect(res.status).toBe(401);
  });
});

describe('PATCH /api/master-parts/:id', () => {
  it('admin can update part price range', async () => {
    if (!createdPartId) return;

    const res = await request(app)
      .patch(`/api/master-parts/${createdPartId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priceMin: 600, priceMax: 2500 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(true);
  });

  it('admin can deactivate a part', async () => {
    if (!createdPartId) return;

    const res = await request(app)
      .patch(`/api/master-parts/${createdPartId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
  });

  it('non-admin cannot update part (403)', async () => {
    if (!createdPartId) return;

    const res = await request(app)
      .patch(`/api/master-parts/${createdPartId}`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ priceMax: 9999 });

    expect(res.status).toBe(403);
  });

  it('returns 404 for non-existent part', async () => {
    const res = await request(app)
      .patch('/api/master-parts/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priceMax: 100 });

    expect(res.status).toBe(404);
  });
});
