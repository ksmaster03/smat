-- Migration: 005_create_documents.sql
-- Created: 2026-03-27

BEGIN;

-- Job Summaries (สรุปงาน)
CREATE TABLE IF NOT EXISTS job_summaries (
  id                  UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id       UUID    NOT NULL REFERENCES work_orders(id),
  quotation_id        UUID    NOT NULL REFERENCES quotations(id),
  created_by          UUID    NOT NULL REFERENCES users(id),
  mileage_at_finish   INT,
  service_date        DATE    NOT NULL DEFAULT CURRENT_DATE,
  subtotal            NUMERIC(12,2) NOT NULL DEFAULT 0,
  vat_amount          NUMERIC(12,2) NOT NULL DEFAULT 0,
  grand_total         NUMERIC(12,2) NOT NULL DEFAULT 0,
  extra_items_json    JSONB   NOT NULL DEFAULT '[]',
  has_red_flag        BOOLEAN NOT NULL DEFAULT FALSE,
  payment_status      TEXT    NOT NULL DEFAULT 'pending'
                      CHECK (payment_status IN ('pending','partial','complete','hold')),
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at          TIMESTAMPTZ,
  UNIQUE (work_order_id)  -- one summary per WO
);
CREATE INDEX IF NOT EXISTS idx_js_wo      ON job_summaries(work_order_id);
CREATE INDEX IF NOT EXISTS idx_js_payment ON job_summaries(payment_status) WHERE deleted_at IS NULL;

-- Billing Records (ใบวางบิล)
CREATE TABLE IF NOT EXISTS billing_records (
  id                UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  job_summary_id    UUID    REFERENCES job_summaries(id),
  work_order_id     UUID    NOT NULL REFERENCES work_orders(id),
  service_center_id UUID    NOT NULL REFERENCES service_centers(id),
  invoice_number    TEXT    NOT NULL UNIQUE,
  billing_date      DATE    NOT NULL,
  amount_excl_vat   NUMERIC(12,2) NOT NULL,
  vat_amount        NUMERIC(12,2) NOT NULL,
  total_incl_vat    NUMERIC(12,2) NOT NULL,
  billone_ref       TEXT,            -- BillOne REST API reference
  payment_flag      TEXT    NOT NULL DEFAULT 'green'
                    CHECK (payment_flag IN ('green','yellow','red')),
  flag_reason       TEXT,
  paid_at           TIMESTAMPTZ,
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_br_wo     ON billing_records(work_order_id);
CREATE INDEX IF NOT EXISTS idx_br_sc     ON billing_records(service_center_id);
CREATE INDEX IF NOT EXISTS idx_br_flag   ON billing_records(payment_flag);
CREATE INDEX IF NOT EXISTS idx_br_inv    ON billing_records(invoice_number);

-- File uploads (document store)
CREATE TABLE IF NOT EXISTS documents (
  id          UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT  NOT NULL,   -- 'quotation' | 'job_summary' | 'billing'
  entity_id   UUID  NOT NULL,
  file_name   TEXT  NOT NULL,
  file_path   TEXT  NOT NULL,   -- local path (Phase 3) or S3 key later
  file_size   INT,
  mime_type   TEXT,
  uploaded_by UUID  NOT NULL REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_doc_entity ON documents(entity_type, entity_id);

-- Waiting-parts reports
CREATE TABLE IF NOT EXISTS waiting_parts (
  id                  UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id       UUID    NOT NULL REFERENCES work_orders(id),
  reported_by         UUID    NOT NULL REFERENCES users(id),
  part_number         TEXT,
  part_description    TEXT    NOT NULL,
  waiting_since       DATE    NOT NULL DEFAULT CURRENT_DATE,
  expected_receipt    DATE,
  notes               TEXT,
  resolved_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_wp_wo ON waiting_parts(work_order_id);

COMMIT;
