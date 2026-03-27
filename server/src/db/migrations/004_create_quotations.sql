-- Migration: 004_create_quotations.sql
-- Created: 2026-03-27

BEGIN;

-- Master parts / price list
CREATE TABLE IF NOT EXISTS master_parts (
  id          UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT  NOT NULL UNIQUE,
  name_th     TEXT  NOT NULL,
  name_en     TEXT,
  brand       TEXT  NOT NULL DEFAULT 'All',
  part_type   TEXT  NOT NULL CHECK (part_type IN ('OEM','Genuine','Aftermarket','Labor')) DEFAULT 'OEM',
  price_min   NUMERIC(12,2) NOT NULL DEFAULT 0,
  price_max   NUMERIC(12,2) NOT NULL DEFAULT 0,
  unit        TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mp_code  ON master_parts(code);
CREATE INDEX IF NOT EXISTS idx_mp_brand ON master_parts(brand);

-- Quotations
CREATE TABLE IF NOT EXISTS quotations (
  id                UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id     UUID    NOT NULL REFERENCES work_orders(id),
  service_center_id UUID    NOT NULL REFERENCES service_centers(id),
  submitted_by      UUID    NOT NULL REFERENCES users(id),
  reviewed_by       UUID    REFERENCES users(id),
  document_url      TEXT,
  ai_confidence     NUMERIC(5,2),
  total_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
  vat_amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  grand_total       NUMERIC(12,2) NOT NULL DEFAULT 0,
  status            TEXT    NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','approved','partially_approved','rejected','resubmit')),
  rejection_reason  TEXT,
  rejection_note    TEXT,
  reviewed_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_qt_wo     ON quotations(work_order_id);
CREATE INDEX IF NOT EXISTS idx_qt_sc     ON quotations(service_center_id);
CREATE INDEX IF NOT EXISTS idx_qt_status ON quotations(status) WHERE deleted_at IS NULL;

-- Quotation line items
CREATE TABLE IF NOT EXISTS quotation_items (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id    UUID    NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  master_part_id  UUID    REFERENCES master_parts(id),
  description     TEXT    NOT NULL,
  quantity        NUMERIC(10,3) NOT NULL DEFAULT 1,
  unit_price      NUMERIC(12,2) NOT NULL,
  total_price     NUMERIC(12,2) NOT NULL,
  is_within_master BOOLEAN NOT NULL DEFAULT TRUE,
  ai_extracted    BOOLEAN NOT NULL DEFAULT FALSE,
  approved        BOOLEAN,           -- NULL = not decided, TRUE = approved, FALSE = rejected (partial)
  sort_order      INT     NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_qi_quotation ON quotation_items(quotation_id);

-- Seed demo master parts
INSERT INTO master_parts (code, name_th, name_en, brand, part_type, price_min, price_max, unit)
VALUES
  ('PT-0001','น้ำมันเครื่อง 5W-30','Engine Oil 5W-30','All','OEM',0,1500,'ลิตร'),
  ('PT-0002','กรองน้ำมันเครื่อง','Oil Filter','All','OEM',80,350,'ชิ้น'),
  ('PT-0003','แผ่นเบรคหน้า','Front Brake Pad','All','OEM',800,4800,'ชุด'),
  ('PT-0004','กรองอากาศ','Air Filter','All','OEM',200,800,'ชิ้น'),
  ('PT-0005','หัวเทียน','Spark Plug','All','Genuine',100,600,'ชุด'),
  ('LB-0001','ค่าแรงช่าง','Labor Cost','All','Labor',0,5000,'ชั่วโมง')
ON CONFLICT (code) DO NOTHING;

COMMIT;
