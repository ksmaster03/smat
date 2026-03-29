// Load test env before anything else
import 'dotenv/config';
import { pool } from '../db/pool.js';

// Override DATABASE_URL for tests if not set
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:5432/smat_db';
}
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'smat-dev-secret-min-32-chars-here!!';
}
if (!process.env.JWT_REFRESH_SECRET) {
  process.env.JWT_REFRESH_SECRET = 'smat-refresh-secret-min-32-chars!!';
}
process.env.NODE_ENV = 'test';

import bcrypt from 'bcrypt';

beforeAll(async () => {
  // Truncate all tables in FK-safe order and re-seed
  await pool.query(`
    TRUNCATE
      api_keys,
      loaner_assignments, loaner_cars,
      integration_logs, webhook_events, audit_logs,
      notifications, message_reads, messages, chat_rooms,
      waiting_parts, documents, billing_records, job_summaries,
      quotation_items, quotations, master_parts, master_job_types,
      work_orders, vehicles, service_centers,
      refresh_tokens, users
    RESTART IDENTITY CASCADE
  `);

  // Seed admin user
  const adminHash = await bcrypt.hash('Admin@1234', 10);
  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, TRUE)`,
    ['admin@smat.co.th', adminHash, 'Admin User', 'admin']
  );

  // Seed cs_officer
  const csHash = await bcrypt.hash('Test@1234', 10);
  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, TRUE)`,
    ['cs@smat.co.th', csHash, 'CS Officer', 'cs_officer']
  );

  // Seed inspector
  const inspHash = await bcrypt.hash('Test@1234', 10);
  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, TRUE)`,
    ['inspector@smat.co.th', inspHash, 'Inspector User', 'inspector']
  );

  // Seed payment user
  const payHash = await bcrypt.hash('Test@1234', 10);
  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, TRUE)`,
    ['payment@smat.co.th', payHash, 'Payment User', 'payment']
  );

  // Seed service_center user (need service center linked)
  const scUserHash = await bcrypt.hash('Test@1234', 10);
  const scUserRes = await pool.query<{ id: string }>(
    `INSERT INTO users (email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, TRUE) RETURNING id`,
    ['service@smat.co.th', scUserHash, 'Service Center User', 'service_center']
  );

  // Create a service center linked to sc user
  await pool.query(
    `INSERT INTO service_centers (name_th, code, brand, tier, user_id, is_active)
     VALUES ($1, $2, $3, $4, $5, TRUE)`,
    ['ศูนย์บริการทดสอบ', 'TEST-SC-001', 'Toyota', 'A', scUserRes.rows[0].id]
  );

  // Seed loaner cars for loaner car tests
  await pool.query(`
    INSERT INTO loaner_cars (plate, brand, model, color, is_available)
    VALUES ('ทล 1234', 'Toyota', 'Yaris', 'White', TRUE),
           ('ทล 5678', 'Honda',  'City',  'Silver', FALSE)
    ON CONFLICT (plate) DO NOTHING
  `);
});

afterAll(async () => {
  await pool.end();
});
