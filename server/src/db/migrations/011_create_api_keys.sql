-- Migration: 011_create_api_keys.sql
-- Created: 2026-03-27

BEGIN;

CREATE TABLE IF NOT EXISTS api_keys (
  id           UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT  NOT NULL,
  service      TEXT  NOT NULL CHECK (service IN ('salesforce','billone','sap','textract','bedrock')),
  key_hash     TEXT  NOT NULL,
  key_masked   TEXT  NOT NULL,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  last_used_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_service ON api_keys(service);

COMMIT;
