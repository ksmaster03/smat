-- Migration: 010_create_loaner_cars.sql
-- Created: 2026-03-27

BEGIN;

CREATE TABLE IF NOT EXISTS loaner_cars (
  id           UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  plate        TEXT  NOT NULL UNIQUE,
  brand        TEXT  NOT NULL,
  model        TEXT  NOT NULL,
  color        TEXT,
  year         INT,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loaner_assignments (
  id             UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id  UUID  NOT NULL REFERENCES work_orders(id),
  loaner_car_id  UUID  NOT NULL REFERENCES loaner_cars(id),
  start_date     DATE  NOT NULL,
  end_date       DATE,
  status         TEXT  NOT NULL DEFAULT 'active' CHECK (status IN ('active','returned')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loaner_asgn_wo  ON loaner_assignments(work_order_id);
CREATE INDEX IF NOT EXISTS idx_loaner_asgn_car ON loaner_assignments(loaner_car_id);
CREATE INDEX IF NOT EXISTS idx_loaner_asgn_status ON loaner_assignments(status);

COMMIT;
