BEGIN;
ALTER TABLE billing_records
  ADD COLUMN IF NOT EXISTS qt_id UUID REFERENCES quotations(id),
  ADD COLUMN IF NOT EXISTS invoice_items JSONB,
  ADD COLUMN IF NOT EXISTS match_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (match_status IN ('matched','adjusted','pending')),
  ADD COLUMN IF NOT EXISTS document_url TEXT;
COMMIT;
