CREATE TABLE IF NOT EXISTS service_center_requests (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_name    TEXT NOT NULL,
  brand          TEXT NOT NULL,
  province       TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone          TEXT NOT NULL,
  email          TEXT NOT NULL,
  address        TEXT,
  notes          TEXT,
  status         TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','approved','rejected')),
  reviewed_by    UUID REFERENCES users(id),
  reviewed_at    TIMESTAMPTZ,
  review_notes   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sc_requests_status ON service_center_requests(status);
