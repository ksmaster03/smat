import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let createdCenterId: string;

const centerCode = `SC-TEST-${Date.now()}`;

beforeAll(async () => {
  app = createTestApp();
  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const csLogin = await loginAs(app, 'cs_officer');
  csToken = csLogin.token;
});

describe('GET /api/service-centers', () => {
  it('authenticated user can list service centers', async () => {
    const res = await request(app)
      .get('/api/service-centers')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    // The seeded service center should be present
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('supports search filter', async () => {
    const res = await request(app)
      .get('/api/service-centers?search=ทดสอบ')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('supports brand filter', async () => {
    const res = await request(app)
      .get('/api/service-centers?brand=Toyota')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const items: { brand: string }[] = res.body.data;
    items.forEach((item) => {
      expect(item.brand).toBe('Toyota');
    });
  });

  it('unauthenticated returns 401', async () => {
    const res = await request(app).get('/api/service-centers');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/service-centers', () => {
  it('admin can create a service center', async () => {
    const res = await request(app)
      .post('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nameTh: 'ศูนย์บริการทดสอบ 2',
        code: centerCode,
        brand: 'Honda',
        tier: 'B',
        phone: '02-111-2222',
        email: 'sc2@test.co.th',
        address: 'กรุงเทพมหานคร',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    createdCenterId = res.body.data.id;
  });

  it('returns 409 on duplicate code', async () => {
    const res = await request(app)
      .post('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nameTh: 'ศูนย์ซ้ำ',
        code: centerCode, // same code
        brand: 'Toyota',
      });

    expect(res.status).toBe(409);
  });

  it('non-admin cannot create service center (403)', async () => {
    const res = await request(app)
      .post('/api/service-centers')
      .set('Authorization', `Bearer ${csToken}`)
      .send({
        nameTh: 'Forbidden Center',
        code: 'FORBIDDEN-SC',
        brand: 'Toyota',
      });

    expect(res.status).toBe(403);
  });

  it('returns 400 on missing required fields', async () => {
    const res = await request(app)
      .post('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nameTh: 'Missing fields' });

    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/service-centers/:id', () => {
  it('admin can update service center info', async () => {
    if (!createdCenterId) return;

    const res = await request(app)
      .patch(`/api/service-centers/${createdCenterId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nameTh: 'ศูนย์บริการทดสอบ Updated',
        tier: 'A',
        phone: '02-333-4444',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(true);
  });

  it('admin can deactivate a service center', async () => {
    if (!createdCenterId) return;

    const res = await request(app)
      .patch(`/api/service-centers/${createdCenterId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
  });

  it('non-admin cannot update service center (403)', async () => {
    if (!createdCenterId) return;

    const res = await request(app)
      .patch(`/api/service-centers/${createdCenterId}`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ tier: 'C' });

    expect(res.status).toBe(403);
  });

  it('returns 404 for non-existent center', async () => {
    const res = await request(app)
      .patch('/api/service-centers/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tier: 'C' });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/service-centers/:id', () => {
  it('admin can soft-delete a service center', async () => {
    if (!createdCenterId) return;

    const res = await request(app)
      .delete(`/api/service-centers/${createdCenterId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.deleted).toBe(true);
  });

  it('deleted center no longer appears in list', async () => {
    if (!createdCenterId) return;

    const res = await request(app)
      .get('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`);

    const found = res.body.data.find((sc: { id: string }) => sc.id === createdCenterId);
    expect(found).toBeUndefined();
  });

  it('returns 404 when deleting already-deleted center', async () => {
    if (!createdCenterId) return;

    const res = await request(app)
      .delete(`/api/service-centers/${createdCenterId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });

  it('non-admin cannot delete service center (403)', async () => {
    const res = await request(app)
      .delete(`/api/service-centers/00000000-0000-0000-0000-000000000000`)
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
  });
});

/* ── Google Maps fields (migration 020) ─────────────────── */
describe('PATCH /api/service-centers/:id — maps fields', () => {
  let mapsCenterId: string;

  beforeAll(async () => {
    // Create a fresh center for maps tests
    const res = await request(app)
      .post('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nameTh: 'ศูนย์ทดสอบแผนที่',
        code:   `MAP-TEST-${Date.now()}`,
        brand:  'Toyota',
      });
    mapsCenterId = res.body.data?.id;
  });

  it('admin can update mapsUrl, lat, lng, openHours, googleRating', async () => {
    if (!mapsCenterId) return;

    const res = await request(app)
      .patch(`/api/service-centers/${mapsCenterId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        mapsUrl:      'https://maps.google.com/?q=13.7563,100.5018',
        lat:          13.7563,
        lng:          100.5018,
        openHours:    'จันทร์-ศุกร์ 08:00-17:00',
        googleRating: 4.5,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
  });

  it('updated center has maps fields in GET response', async () => {
    if (!mapsCenterId) return;

    const res = await request(app)
      .get('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`);

    const sc = res.body.data.find((s: { id: string }) => s.id === mapsCenterId);
    expect(sc?.maps_url).toBeTruthy();
    expect(Number(sc?.lat)).toBeCloseTo(13.7563, 3);
    expect(Number(sc?.lng)).toBeCloseTo(100.5018, 3);
    expect(sc?.open_hours).toBe('จันทร์-ศุกร์ 08:00-17:00');
    expect(Number(sc?.google_rating)).toBeCloseTo(4.5, 1);
  });

  it('can clear maps fields by setting null values', async () => {
    if (!mapsCenterId) return;

    const res = await request(app)
      .patch(`/api/service-centers/${mapsCenterId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ openHours: '' });

    expect(res.status).toBe(200);
  });

  it('POST /api/service-centers accepts Isuzu brand (migration 020)', async () => {
    const res = await request(app)
      .post('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nameTh: 'อีซูซุทดสอบ',
        code:   `ISZ-TEST-${Date.now()}`,
        brand:  'Isuzu',
      });

    expect(res.status).toBe(201);
  });
});
