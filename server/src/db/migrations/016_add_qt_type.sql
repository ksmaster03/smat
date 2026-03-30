-- Migration: 016_add_qt_type.sql
-- Add qt_type to quotations to distinguish initial QT from summary (ใบสรุปยอด)

BEGIN;

ALTER TABLE quotations
  ADD COLUMN IF NOT EXISTS qt_type TEXT NOT NULL DEFAULT 'quotation'
  CHECK (qt_type IN ('quotation', 'summary'));

CREATE INDEX IF NOT EXISTS idx_qt_type ON quotations(qt_type) WHERE deleted_at IS NULL;

COMMIT;
