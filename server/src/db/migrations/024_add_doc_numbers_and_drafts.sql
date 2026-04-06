-- Migration: 024_add_doc_numbers_and_drafts.sql
-- Add auto-generated document numbers and draft support

BEGIN;

-- Document number sequence table (race-condition-safe)
CREATE TABLE IF NOT EXISTS doc_number_sequences (
  prefix TEXT NOT NULL,
  year   INT  NOT NULL,
  seq    INT  NOT NULL DEFAULT 0,
  PRIMARY KEY (prefix, year)
);

-- Atomic function to get next document number
CREATE OR REPLACE FUNCTION next_doc_number(p_prefix TEXT) RETURNS TEXT AS $$
DECLARE
  v_year INT := EXTRACT(YEAR FROM NOW())::INT;
  v_seq  INT;
BEGIN
  INSERT INTO doc_number_sequences (prefix, year, seq)
  VALUES (p_prefix, v_year, 1)
  ON CONFLICT (prefix, year)
  DO UPDATE SET seq = doc_number_sequences.seq + 1
  RETURNING seq INTO v_seq;
  RETURN p_prefix || '-' || v_year::TEXT || '-' || LPAD(v_seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Add qt_number to quotations + allow 'draft' status
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS qt_number TEXT UNIQUE;
ALTER TABLE quotations DROP CONSTRAINT IF EXISTS quotations_status_check;
ALTER TABLE quotations ADD CONSTRAINT quotations_status_check
  CHECK (status IN ('draft','pending','approved','partially_approved','rejected','resubmit'));

-- Add summary_number + doc_status to job_summaries
ALTER TABLE job_summaries ADD COLUMN IF NOT EXISTS summary_number TEXT UNIQUE;
ALTER TABLE job_summaries ADD COLUMN IF NOT EXISTS doc_status TEXT NOT NULL DEFAULT 'submitted'
  CHECK (doc_status IN ('draft','submitted'));

-- Add doc_status to billing_records
ALTER TABLE billing_records ADD COLUMN IF NOT EXISTS doc_status TEXT NOT NULL DEFAULT 'submitted'
  CHECK (doc_status IN ('draft','submitted'));

-- Back-fill: existing quotations without qt_number get one generated
UPDATE quotations SET qt_number = next_doc_number('QT') WHERE qt_number IS NULL AND status != 'draft';

-- Index for draft lookups
CREATE INDEX IF NOT EXISTS idx_qt_status_sc ON quotations(service_center_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_js_docstatus ON job_summaries(doc_status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_br_docstatus ON billing_records(doc_status);

COMMIT;
