import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let paymentToken: string;
let csToken: string;
let scToken: string;

const TODAY = new Date().toISOString().slice(0, 10);
const MONTH_START = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`;

beforeAll(async () => {
  app = createTestApp();
  adminToken   = (await loginAs(app, 'admin')).token;
  paymentToken = (await loginAs(app, 'payment')).token;
  csToken      = (await loginAs(app, 'cs_officer')).token;
  scToken      = (await loginAs(app, 'service_center')).token;
});

const REPORT_ENDPOINTS = [
  '/api/reports/spare-car-daily',
  '/api/reports/daily-maintenance',
  '/api/reports/repair-status',
  '/api/reports/customer-notification',
  '/api/reports/reject-qt',
  '/api/reports/qt-over-5k',
];

describe('GET /api/reports/* — authorization', () => {
  for (const endpoint of REPORT_ENDPOINTS) {
    it(`admin can access ${endpoint}`, async () => {
      const res = await request(app)
        .get(endpoint)
        .query({ dateFrom: MONTH_START, dateTo: TODAY })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data?.items)).toBe(true);
      expect(typeof res.body.data?.total).toBe('number');
    });

    it(`payment role can access ${endpoint}`, async () => {
      const res = await request(app)
        .get(endpoint)
        .query({ dateFrom: MONTH_START, dateTo: TODAY })
        .set('Authorization', `Bearer ${paymentToken}`);

      expect(res.status).toBe(200);
    });

    it(`cs_officer cannot access ${endpoint} (403)`, async () => {
      const res = await request(app)
        .get(endpoint)
        .query({ dateFrom: MONTH_START, dateTo: TODAY })
        .set('Authorization', `Bearer ${csToken}`);

      expect(res.status).toBe(403);
    });

    it(`service_center cannot access ${endpoint} (403)`, async () => {
      const res = await request(app)
        .get(endpoint)
        .query({ dateFrom: MONTH_START, dateTo: TODAY })
        .set('Authorization', `Bearer ${scToken}`);

      expect(res.status).toBe(403);
    });
  }
});

describe('GET /api/reports/* — date filters', () => {
  it('returns items with dateFrom/dateTo filter', async () => {
    const res = await request(app)
      .get('/api/reports/daily-maintenance')
      .query({ dateFrom: MONTH_START, dateTo: TODAY, page: 1, limit: 10 })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(typeof res.body.data.total).toBe('number');
  });

  it('returns empty list when date range has no data', async () => {
    const res = await request(app)
      .get('/api/reports/daily-maintenance')
      .query({ dateFrom: '2000-01-01', dateTo: '2000-01-02' })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(0);
  });

  it('supports pagination with page and limit', async () => {
    const res = await request(app)
      .get('/api/reports/repair-status')
      .query({ dateFrom: MONTH_START, dateTo: TODAY, page: 1, limit: 5 })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBeLessThanOrEqual(5);
  });
});

describe('GET /api/reports/reject-qt', () => {
  it('returns rejected quotations with reason field', async () => {
    const res = await request(app)
      .get('/api/reports/reject-qt')
      .query({ dateFrom: MONTH_START, dateTo: TODAY })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const items = res.body.data.items;
    if (items.length > 0) {
      expect(items[0]).toHaveProperty('wo_number');
      expect(items[0]).toHaveProperty('rejection_reason');
    }
  });
});

describe('GET /api/quotations/reject-stats', () => {
  it('inspector can access reject stats', async () => {
    const inspToken = (await loginAs(app, 'inspector')).token;
    const res = await request(app)
      .get('/api/quotations/reject-stats')
      .set('Authorization', `Bearer ${inspToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    if (res.body.data.length > 0) {
      const stat = res.body.data[0];
      expect(stat).toHaveProperty('center_id');
      expect(stat).toHaveProperty('total_reviewed');
      expect(stat).toHaveProperty('rejected');
      expect(stat).toHaveProperty('reject_rate');
    }
  });

  it('admin can access reject stats', async () => {
    const res = await request(app)
      .get('/api/quotations/reject-stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  it('service_center cannot access reject stats (403)', async () => {
    const res = await request(app)
      .get('/api/quotations/reject-stats')
      .set('Authorization', `Bearer ${scToken}`);

    expect(res.status).toBe(403);
  });
});

describe('GET /api/quotations/reject-reasons', () => {
  it('inspector can access reject reasons breakdown', async () => {
    const inspToken = (await loginAs(app, 'inspector')).token;
    const res = await request(app)
      .get('/api/quotations/reject-reasons')
      .set('Authorization', `Bearer ${inspToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    if (res.body.data.length > 0) {
      expect(res.body.data[0]).toHaveProperty('reason');
      expect(res.body.data[0]).toHaveProperty('count');
    }
  });
});

describe('GET /api/reports/:type — 401 without token', () => {
  it('returns 401 when unauthenticated', async () => {
    const res = await request(app)
      .get('/api/reports/daily-maintenance')
      .query({ dateFrom: MONTH_START, dateTo: TODAY });

    expect(res.status).toBe(401);
  });
});
