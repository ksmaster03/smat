-- Migration: 025_urgent_qt_draft.sql
-- Add is_urgent flag to quotations and job_type_id to work_orders for urgent draft support

BEGIN;

-- Mark QTs created via urgent draft flow
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN NOT NULL DEFAULT FALSE;

-- Store which job type was selected when creating the urgent WO
ALTER TABLE work_orders ADD COLUMN IF NOT EXISTS job_type_id UUID REFERENCES master_job_types(id);

COMMIT;
