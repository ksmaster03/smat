-- Migration: 001_create_users.sql
-- Created: 2026-03-27

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  full_name     TEXT        NOT NULL,
  role          TEXT        NOT NULL CHECK (role IN ('cs_officer','inspector','service_center','payment','admin')),
  department    TEXT,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  mfa_enabled   BOOLEAN     NOT NULL DEFAULT FALSE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email  ON users(email)  WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_users_role   ON users(role)   WHERE deleted_at IS NULL;

-- Refresh tokens table (sliding window rotation)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT        NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rt_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_rt_hash    ON refresh_tokens(token_hash);

-- Seed: default admin
INSERT INTO users (email, password_hash, full_name, role, department)
VALUES (
  'admin@smat.co.th',
  -- password: Admin@1234  (bcrypt cost 12 — replace after first login)
  '$2b$12$a.oZl0qvFvGCfx4RFZhfMebpb5bZK/w26KTUPoTRIuuV5pt1oA3ra',
  'System Administrator',
  'admin',
  'SMAT HQ'
) ON CONFLICT (email) DO NOTHING;

COMMIT;
