ALTER TABLE service_centers
  ADD COLUMN IF NOT EXISTS maps_url      TEXT,
  ADD COLUMN IF NOT EXISTS lat           NUMERIC(10,7),
  ADD COLUMN IF NOT EXISTS lng           NUMERIC(10,7),
  ADD COLUMN IF NOT EXISTS open_hours    TEXT,
  ADD COLUMN IF NOT EXISTS google_rating NUMERIC(2,1);

-- Extend brand constraint to include Isuzu
ALTER TABLE service_centers DROP CONSTRAINT IF EXISTS service_centers_brand_check;
ALTER TABLE service_centers ADD CONSTRAINT service_centers_brand_check
  CHECK (brand = ANY (ARRAY['Toyota','Honda','Mazda','Nissan','Suzuki','Isuzu','Other']));
