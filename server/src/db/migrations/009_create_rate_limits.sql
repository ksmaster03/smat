-- Migration: 009_create_rate_limits.sql
-- Created: 2026-03-27
-- Purpose: DB-backed rate limiting that survives server restarts

BEGIN;

CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT        PRIMARY KEY,
  count        INTEGER     NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cleanup index: remove expired windows efficiently
CREATE INDEX IF NOT EXISTS idx_rate_limits_window
  ON rate_limits(window_start);

COMMIT;
