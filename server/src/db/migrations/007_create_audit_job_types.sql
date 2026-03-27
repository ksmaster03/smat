-- Migration: 007_create_audit_job_types.sql
-- Created: 2026-03-27

BEGIN;

-- Audit log
CREATE TABLE IF NOT EXISTS audit_logs (
  id          UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID  REFERENCES users(id),
  user_email  TEXT,
  action      TEXT  NOT NULL,  -- 'login','logout','create','update','delete','approve','reject','upload'
  entity_type TEXT,
  entity_id   UUID,
  description TEXT,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_user    ON audit_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action  ON audit_logs(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_entity  ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_ts      ON audit_logs(created_at DESC);

-- Job types master (ประเภทงาน / อาการเสีย)
CREATE TABLE IF NOT EXISTS master_job_types (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT    NOT NULL UNIQUE,
  name_th         TEXT    NOT NULL,
  name_en         TEXT,
  category        TEXT    NOT NULL CHECK (category IN ('General','Emergency','Periodic','Claim')) DEFAULT 'General',
  symptoms        TEXT,
  avg_amount      NUMERIC(12,2),
  requires_qt     TEXT    NOT NULL DEFAULT 'above_5000'
                  CHECK (requires_qt IN ('always','above_5000','never')),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mjt_category ON master_job_types(category) WHERE is_active = TRUE;

-- Seed
INSERT INTO master_job_types (code, name_th, name_en, category, avg_amount, requires_qt)
VALUES
  ('JT-001','เปลี่ยนถ่ายน้ำมันเครื่อง','Engine Oil Change','Periodic',1500,'above_5000'),
  ('JT-002','ตรวจเช็คระยะ','Periodic Service','Periodic',3500,'above_5000'),
  ('JT-003','ซ่อมเครื่องยนต์','Engine Repair','General',18000,'always'),
  ('JT-004','ซ่อมฉุกเฉิน','Emergency Repair','Emergency',8000,'always'),
  ('JT-005','เคลมประกัน','Insurance Claim','Claim',12000,'always')
ON CONFLICT (code) DO NOTHING;

COMMIT;
