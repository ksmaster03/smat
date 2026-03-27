-- Migration: 003_create_vehicles_and_workorders.sql
-- Created: 2026-03-27

BEGIN;

CREATE TABLE IF NOT EXISTS vehicles (
  id            UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  plate         TEXT  NOT NULL,
  plate_province TEXT NOT NULL DEFAULT 'กรุงเทพมหานคร',
  brand         TEXT  NOT NULL,
  model         TEXT  NOT NULL,
  year          INT,
  color         TEXT,
  vin           TEXT  UNIQUE,
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  contract_number TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles(plate, plate_province);
CREATE INDEX IF NOT EXISTS idx_vehicles_contract ON vehicles(contract_number);

CREATE TABLE IF NOT EXISTS work_orders (
  id                 UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  wo_number          TEXT  NOT NULL UNIQUE,  -- e.g. WO-2026-00001
  vehicle_id         UUID  NOT NULL REFERENCES vehicles(id),
  service_center_id  UUID  REFERENCES service_centers(id),
  assigned_cs_id     UUID  REFERENCES users(id),
  assigned_inspector_id UUID REFERENCES users(id),
  sf_record_id       TEXT,                   -- Salesforce WO ID
  service_type       TEXT  NOT NULL CHECK (service_type IN ('General','Emergency','Periodic','Claim')),
  job_type_code      TEXT,
  description        TEXT,
  status             TEXT  NOT NULL DEFAULT 'Scheduled'
                     CHECK (status IN ('Scheduled','In Service','Waiting Parts','Pending Payment','Service Finished','Closed')),
  emergency_flag     BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_date     DATE,
  service_start_at   TIMESTAMPTZ,
  service_finish_at  TIMESTAMPTZ,
  closed_at          TIMESTAMPTZ,
  sf_synced_at       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_wo_vehicle    ON work_orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_wo_sc         ON work_orders(service_center_id);
CREATE INDEX IF NOT EXISTS idx_wo_status     ON work_orders(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_wo_sf_id      ON work_orders(sf_record_id);
CREATE INDEX IF NOT EXISTS idx_wo_created    ON work_orders(created_at DESC);

-- Auto-generate WO number
CREATE SEQUENCE IF NOT EXISTS wo_seq START 1;

CREATE OR REPLACE FUNCTION generate_wo_number() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.wo_number IS NULL OR NEW.wo_number = '' THEN
    NEW.wo_number := 'WO-' || to_char(NOW(), 'YYYY') || '-' || LPAD(nextval('wo_seq')::TEXT, 5, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_wo_number ON work_orders;
CREATE TRIGGER trg_wo_number
  BEFORE INSERT ON work_orders
  FOR EACH ROW EXECUTE FUNCTION generate_wo_number();

COMMIT;
