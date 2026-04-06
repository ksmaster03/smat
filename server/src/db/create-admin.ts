/**
 * One-time script to create the initial admin user in production.
 * Usage: tsx src/db/create-admin.ts
 * Set ADMIN_EMAIL / ADMIN_PASSWORD env vars to override defaults.
 */
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { pool } from './pool.js';

const email = process.env.ADMIN_EMAIL ?? 'admin@smat.co.th';
const password = process.env.ADMIN_PASSWORD ?? 'Admin@1234';
const name = process.env.ADMIN_NAME ?? 'System Admin';

async function main() {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount && existing.rowCount > 0) {
    console.log(`Admin user already exists: ${email}`);
    await pool.end();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const res = await pool.query<{ id: string }>(
    `INSERT INTO users (email, password_hash, name, role, is_active)
     VALUES ($1, $2, $3, 'admin', true)
     RETURNING id`,
    [email, passwordHash, name]
  );
  console.log(`Admin created: ${email} (id=${res.rows[0].id})`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
