import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createTestApp } from './createApp.js';
import { loginAs } from './helpers.js';
import type { Express } from 'express';

let app: Express;
let adminToken: string;
let createdUserId: string;

beforeAll(async () => {
  app = createTestApp();
  const login = await loginAs(app, 'admin');
  adminToken = login.token;
});

describe('GET /api/users', () => {
  it('admin can list all users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    // Check shape
    const user = res.body.data[0];
    expect(user).toHaveProperty('id');
    expect(user).toHaveProperty('email');
    expect(user).toHaveProperty('role');
  });

  it('non-admin gets 403', async () => {
    const { token } = await loginAs(app, 'cs_officer');
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('unauthenticated gets 401', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/users', () => {
  it('admin can create a new user', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'newuser@smat.co.th',
        password: 'NewPass@123',
        fullName: 'New Test User',
        role: 'cs_officer',
        department: 'Operations',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    createdUserId = res.body.data.id;
  });

  it('returns 409 on duplicate email', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'admin@smat.co.th', // already exists
        password: 'NewPass@123',
        fullName: 'Duplicate Admin',
        role: 'admin',
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 on invalid role', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'badrole@smat.co.th',
        password: 'NewPass@123',
        fullName: 'Bad Role',
        role: 'invalid_role',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 on short password', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'shortpass@smat.co.th',
        password: '12345',
        fullName: 'Short Pass',
        role: 'cs_officer',
      });

    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/users/:id', () => {
  it('admin can update user name and role', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fullName: 'Updated Name', role: 'inspector' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(true);
  });

  it('returns 404 for non-existent user', async () => {
    const res = await request(app)
      .patch('/api/users/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fullName: 'Ghost User' });

    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/users/:id/status', () => {
  it('admin can deactivate a user', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(true);
  });

  it('admin cannot deactivate themselves', async () => {
    // Get admin id
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    const adminId = meRes.body.data.id;

    const res = await request(app)
      .patch(`/api/users/${adminId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(403);
  });

  it('returns 400 on invalid body', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: 'not-a-boolean' });

    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/users/:id/reset-password', () => {
  it('admin can reset a user password', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newPassword: 'ResetPass@456' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reset).toBe(true);
  });

  it('returns 400 on short new password', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newPassword: '123' });

    expect(res.status).toBe(400);
  });
});

/* ── New PATCH /api/users/:id fields (email, password, SC) ── */
describe('PATCH /api/users/:id — extended fields', () => {
  it('admin can update user email', async () => {
    if (!createdUserId) return;
    const newEmail = `updated-${Date.now()}@smat.co.th`;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: newEmail });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
  });

  it('returns 409 when updating email to one that already exists', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'admin@smat.co.th' }); // already taken

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('admin can change user password via PATCH (newPassword field)', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newPassword: 'NewSecure@789' });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
  });

  it('rejects newPassword shorter than 8 chars', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newPassword: 'short' });

    expect(res.status).toBe(400);
  });

  it('returns 400 on invalid email format in update', async () => {
    if (!createdUserId) return;

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'not-valid-email' });

    expect(res.status).toBe(400);
  });

  it('admin cannot change their own role', async () => {
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    const adminId = meRes.body.data.id;

    const res = await request(app)
      .patch(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'cs_officer' });

    expect(res.status).toBe(403);
  });

  it('GET /api/users response includes service_center_id field', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const user = res.body.data[0];
    expect(user).toHaveProperty('service_center_id');
    expect(user).toHaveProperty('service_center_name');
    expect(user).toHaveProperty('service_center_code');
  });

  it('admin can link a service center to a service_center role user', async () => {
    if (!createdUserId) return;

    // First change user to service_center role
    await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'service_center' });

    // Get a service center id
    const scRes = await request(app)
      .get('/api/service-centers')
      .set('Authorization', `Bearer ${adminToken}`);
    const sc = scRes.body.data[0];
    if (!sc) return; // no service centers seeded

    const res = await request(app)
      .patch(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ serviceCenterId: sc.id });

    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);

    // Verify user now shows linked SC
    const listRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    const updated = listRes.body.data.find((u: { id: string }) => u.id === createdUserId);
    expect(updated?.service_center_id).toBe(sc.id);
  });
});
