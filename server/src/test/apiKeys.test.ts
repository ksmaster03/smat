import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let csToken: string;
let inspectorToken: string;
let createdId: string;

beforeAll(async () => {
  app = createTestApp();
  adminToken    = (await loginAs(app, 'admin')).token;
  csToken       = (await loginAs(app, 'cs_officer')).token;
  inspectorToken = (await loginAs(app, 'inspector')).token;
});

describe('GET /api/api-keys', () => {
  it('admin can list API keys', async () => {
    const res = await request(app)
      .get('/api/api-keys')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('cs_officer cannot list API keys (403)', async () => {
    const res = await request(app)
      .get('/api/api-keys')
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
  });

  it('inspector cannot list API keys (403)', async () => {
    const res = await request(app)
      .get('/api/api-keys')
      .set('Authorization', `Bearer ${inspectorToken}`);

    expect(res.status).toBe(403);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/api-keys');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/api-keys', () => {
  it('admin can create an API key', async () => {
    const res = await request(app)
      .post('/api/api-keys')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name:    'Test Salesforce Key',
        service: 'salesforce',
        key:     'sk-test-12345678-abcdefgh',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.key_masked).toBeDefined();
    // Plain key should be returned only on creation
    expect(res.body.data.key_plain).toBeDefined();
    // Masked key should NOT be the full key
    expect(res.body.data.key_masked).not.toBe('sk-test-12345678-abcdefgh');
    createdId = res.body.data.id;
  });

  it('returns 400 when key is too short', async () => {
    const res = await request(app)
      .post('/api/api-keys')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Short Key', service: 'billone', key: 'short' });

    expect(res.status).toBe(400);
  });

  it('returns 400 when service is invalid', async () => {
    const res = await request(app)
      .post('/api/api-keys')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad Service Key', service: 'invalid_service', key: 'validlongkey123' });

    expect(res.status).toBe(400);
  });

  it('cs_officer cannot create API keys (403)', async () => {
    const res = await request(app)
      .post('/api/api-keys')
      .set('Authorization', `Bearer ${csToken}`)
      .send({ name: 'CS Key', service: 'salesforce', key: 'validlongkey123' });

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/api-keys/:id/rotate', () => {
  it('admin can rotate an API key', async () => {
    if (!createdId) return;

    const res = await request(app)
      .patch(`/api/api-keys/${createdId}/rotate`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // New plain key returned after rotation
    expect(res.body.data.key_plain).toBeDefined();
  });

  it('returns 404 for non-existent key', async () => {
    const res = await request(app)
      .patch('/api/api-keys/00000000-0000-0000-0000-000000000000/rotate')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });

  it('non-admin cannot rotate keys (403)', async () => {
    if (!createdId) return;

    const res = await request(app)
      .patch(`/api/api-keys/${createdId}/rotate`)
      .set('Authorization', `Bearer ${csToken}`);

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/api-keys/:id (toggle active)', () => {
  it('admin can deactivate an API key', async () => {
    if (!createdId) return;

    const res = await request(app)
      .patch(`/api/api-keys/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('non-admin cannot toggle API keys (403)', async () => {
    if (!createdId) return;

    const res = await request(app)
      .patch(`/api/api-keys/${createdId}`)
      .set('Authorization', `Bearer ${csToken}`)
      .send({ isActive: true });

    expect(res.status).toBe(403);
  });
});
