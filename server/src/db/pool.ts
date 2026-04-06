import pg from 'pg';
import { env } from '../env.js';

const sslConfig = env.DATABASE_URL.includes('rds.amazonaws.com')
  ? { rejectUnauthorized: false }
  : undefined;

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  min: env.DB_POOL_MIN,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: sslConfig,
});

pool.on('error', (err) => {
  console.error('Unexpected DB pool error', err);
  process.exit(1);
});
