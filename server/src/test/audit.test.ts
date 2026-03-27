import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;

beforeAll(async () => {
  app = createTestApp();
  const adminLogin = await loginAs(app, 'admin');
  adminToken = adminLogin.token;
  const csLogin = await loginAs(app, 'cs_officer');
  csToken = csLogin.token;

  // Generate some audit entries by performing admin actions
  await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      email: `audituser${Date.now()}@smat.co.th`,
      password: 'AuditPass@123',
      fullName: 'Audit Test User',
      role: 'cs_officer',
    });
});

describe('GET /api/audit', () => {
  it('admin can access audit log', async () => {
    const res = await request(app)
      .get('/api/audit')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('items');
    expect(res.body.data).toHaveProperty('total');
    expect(res.body.data).toHaveProperty('page');
    expect(res.body.data).toHaveProperty('limit');
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('audit items have correct structure', async () => {
    const res = await request(app)
      .get('/api/audit')
      .set('Authorization', `Bearer ${adminToken}`);

    if (res.body.data.items.length > 0) {
      const item = res.body.data.items[0];
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('action');
      expect(item).toHaveProperty('entity_type');
      expect(item).toHaveProperty('created_at');
    }
  });

  it('supports pagination', async () => {
    const res = await request(app)
      .get('/api/audit?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.page).toBe(1);
    expect(res.body.data.limit).toBe(10);
    expect(res.body.data.items.length).toBeLessThanOrEqual(10);
  });

  it('supports action filter', async () => {
    const res = await request(app)
      .get('/api/audit?action=create')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const items: { action: string }[] = res.body.data.items;
    items.forEach((item) => {
      expect(item.action).toBe('create');
    });
  });

  it('supports entityType filter', async () => {
    const res = await request(app)
      .get('/api/audit?entityType=user')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const items: { entity_type: string }[] = res.body.data.items;
    items.forEach((item) => {
      expect(item.entity_type).toBe('user');
    });
  });

  it('non-admin cannot access audit log (403)', async () => {
    const res = await request(app)
      .get('/api/audit')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('unauthenticated returns 401', async () => {
    const res = await request(app).get('/api/audit');
    expect(res.status).toBe(401);
  });
});
