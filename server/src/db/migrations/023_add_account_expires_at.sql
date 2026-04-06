-- Migration: 023_add_account_expires_at.sql
-- Add account expiry date to users

ALTER TABLE users ADD COLUMN IF NOT EXISTS account_expires_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_users_expires ON users(account_expires_at) WHERE account_expires_at IS NOT NULL AND deleted_at IS NULL;
