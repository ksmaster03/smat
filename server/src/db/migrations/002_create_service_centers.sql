-- Migration: 002_create_service_centers.sql
-- Created: 2026-03-27

BEGIN;

CREATE TABLE IF NOT EXISTS service_centers (
  id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT    NOT NULL UNIQUE,
  name_th     TEXT    NOT NULL,
  name_en     TEXT,
  brand       TEXT    NOT NULL CHECK (brand IN ('Toyota','Honda','Mazda','Nissan','Suzuki','Other')),
  tier        TEXT    NOT NULL CHECK (tier IN ('A','B','C')) DEFAULT 'B',
  phone       TEXT,
  email       TEXT,
  address     TEXT,
  user_id     UUID    REFERENCES users(id),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sc_brand ON service_centers(brand) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sc_tier  ON service_centers(tier)  WHERE deleted_at IS NULL;

COMMIT;
