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

  it('admin can update all fields: nameTh, brand, partType, unit', async () => {
    if (!createdPartId) return;

    const res = await request(app)
      .patch(`/api/master-parts/${createdPartId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nameTh: 'ผ้าเบรคอัปเดต', brand: 'All', partType: 'Aftermarket', unit: 'ชิ้น' });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
  });

  it('returns 409 on duplicate code in update', async () => {
    // Create a second part to collide with
    const code2 = `TEST-PART2-${Date.now()}`;
    const createRes = await request(app)
      .post('/api/master-parts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: code2, nameTh: 'ชิ้นส่วนสอง', priceMax: 500 });
    const part2Id = createRes.body.data?.id;
    if (!part2Id || !createdPartId) return;

    // Try to update part2 code to the same as part1
    const res = await request(app)
      .patch(`/api/master-parts/${part2Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: uniqueCode }); // uniqueCode belongs to createdPartId

    expect(res.status).toBe(409);
  });
});

/* ── GET /api/master-parts/import-candidates ────────────── */
describe('GET /api/master-parts/import-candidates', () => {
  it('admin gets a list of import candidates', async () => {
    const res = await request(app)
      .get('/api/master-parts/import-candidates')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('each candidate has required shape', async () => {
    const res = await request(app)
      .get('/api/master-parts/import-candidates')
      .set('Authorization', `Bearer ${adminToken}`);

    if (res.body.data.length > 0) {
      const item = res.body.data[0];
      expect(item).toHaveProperty('description');
      expect(item).toHaveProperty('avgPrice');
      expect(item).toHaveProperty('timesSeen');
      expect(item).toHaveProperty('conflict');
    }
  });

  it('non-admin gets 403', async () => {
    const res = await request(app)
      .get('/api/master-parts/import-candidates')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
  });

  it('unauthenticated gets 401', async () => {
    const res = await request(app)
      .get('/api/master-parts/import-candidates');

    expect(res.status).toBe(401);
  });
});

/* ── POST /api/master-parts/bulk-import ─────────────────── */
describe('POST /api/master-parts/bulk-import', () => {
  it('admin can add new parts via bulk import', async () => {
    const res = await request(app)
      .post('/api/master-parts/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        items: [
          { description: `บัลก์-ทดสอบ-${Date.now()}`, price: 1500, unit: 'ชุด', partType: 'OEM', action: 'add' },
          { description: `บัลก์-ข้าม-${Date.now()}`,  price: 800,  partType: 'Labor', action: 'skip' },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.added).toBe(1);
    expect(res.body.data.skipped).toBe(1);
    expect(res.body.data.overwritten).toBe(0);
  });

  it('overwrite action updates price of existing part', async () => {
    if (!createdPartId) return;

    const res = await request(app)
      .post('/api/master-parts/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        items: [
          { description: 'ผ้าเบรคทดสอบ', price: 999, partType: 'OEM', action: 'overwrite', existingId: createdPartId },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.overwritten).toBe(1);
  });

  it('returns 400 when overwrite action has no existingId', async () => {
    const res = await request(app)
      .post('/api/master-parts/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        items: [
          { description: 'ชิ้นส่วนทดสอบ', price: 500, partType: 'OEM', action: 'overwrite' },
          // missing existingId
        ],
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 on invalid partType', async () => {
    const res = await request(app)
      .post('/api/master-parts/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        items: [{ description: 'ของเถื่อน', price: 100, partType: 'Fake', action: 'add' }],
      });

    expect(res.status).toBe(400);
  });

  it('non-admin gets 403', async () => {
    const res = await request(app)
      .post('/api/master-parts/bulk-import')
      .set('Authorization', `Bearer ${csToken}`)
      .send({ items: [{ description: 'X', price: 1, action: 'skip' }] });

    expect(res.status).toBe(403);
  });

  it('empty items array returns 0 counts', async () => {
    const res = await request(app)
      .post('/api/master-parts/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ items: [] });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ added: 0, overwritten: 0, skipped: 0 });
  });
});
