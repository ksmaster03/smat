-- Migration: 014_add_esignature_sysconfig.sql
-- Created: 2026-03-29

BEGIN;

-- E-Signature fields on quotations
ALTER TABLE quotations
  ADD COLUMN IF NOT EXISTS e_signed_at       TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS e_signed_by_name  TEXT,
  ADD COLUMN IF NOT EXISTS e_signed_doc_url  TEXT;   -- URL of stamped PDF

-- Inspector acknowledgement on waiting_parts
ALTER TABLE waiting_parts
  ADD COLUMN IF NOT EXISTS inspector_confirmed_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS inspector_id            UUID REFERENCES users(id);

-- System-wide key-value configuration store
CREATE TABLE IF NOT EXISTS system_config (
  key        TEXT  PRIMARY KEY,
  value      JSONB NOT NULL DEFAULT '{}',
  updated_by UUID  REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default auto-approval config
INSERT INTO system_config (key, value)
VALUES ('auto_approve', '{"enabled": false, "mode": "flag", "threshold": 5000}')
ON CONFLICT (key) DO NOTHING;

COMMIT;
