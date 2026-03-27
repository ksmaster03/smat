import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let inspectorToken: string;

beforeAll(async () => {
  app = createTestApp();
  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const csLogin = await loginAs(app, 'cs_officer');
  csToken = csLogin.token;
  const inspLogin = await loginAs(app, 'inspector');
  inspectorToken = inspLogin.token;
});

describe('GET /api/roi', () => {
  it('admin can access ROI data', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('cs_officer can access ROI data', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('response contains overview section', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data).toHaveProperty('overview');
    const overview = res.body.data.overview;
    expect(overview).toHaveProperty('totalWo');
    expect(overview).toHaveProperty('closedWo');
    expect(overview).toHaveProperty('inServiceWo');
    expect(overview).toHaveProperty('emergencyWo');
    expect(overview).toHaveProperty('avgServiceHours');
  });

  it('response contains quotation section', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data).toHaveProperty('quotation');
    const qt = res.body.data.quotation;
    expect(qt).toHaveProperty('totalQt');
    expect(qt).toHaveProperty('approvedQt');
    expect(qt).toHaveProperty('rejectedQt');
    expect(qt).toHaveProperty('approvalRate');
    expect(qt).toHaveProperty('avgAiConfidence');
    expect(qt).toHaveProperty('avgReviewMinutes');
  });

  it('response contains billing section', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data).toHaveProperty('billing');
    const billing = res.body.data.billing;
    expect(billing).toHaveProperty('totalBills');
    expect(billing).toHaveProperty('paidBills');
    expect(billing).toHaveProperty('totalRevenue');
    expect(billing).toHaveProperty('collectedRevenue');
    expect(billing).toHaveProperty('redFlagCount');
  });

  it('response contains users section', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data).toHaveProperty('users');
    const users = res.body.data.users;
    expect(users).toHaveProperty('total');
    expect(users).toHaveProperty('csOfficers');
    expect(users).toHaveProperty('inspectors');
    expect(users).toHaveProperty('serviceCenters');
  });

  it('response contains roi section with savings', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data).toHaveProperty('roi');
    const roi = res.body.data.roi;
    expect(roi).toHaveProperty('manualMinutesPerWo');
    expect(roi).toHaveProperty('systemMinutesPerWo');
    expect(roi).toHaveProperty('savedMinutesPerWo');
    expect(roi).toHaveProperty('totalSavedHours');
    expect(roi).toHaveProperty('estimatedCostSavedThb');
    expect(roi.savedMinutesPerWo).toBe(roi.manualMinutesPerWo - roi.systemMinutesPerWo);
  });

  it('inspector cannot access ROI (403)', async () => {
    const res = await request(app)
      .get('/api/roi')
      .set('Authorization', `Bearer ${inspectorToken}`);

    expect(res.status).toBe(403);
  });

  it('unauthenticated returns 401', async () => {
    const res = await request(app).get('/api/roi');
    expect(res.status).toBe(401);
  });
});
