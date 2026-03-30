CREATE TABLE IF NOT EXISTS login_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL,
  method      TEXT NOT NULL CHECK (method IN ('password', 'google', 'refresh')),
  success     BOOLEAN NOT NULL,
  error_msg   TEXT,
  ip_address  TEXT,
  user_agent  TEXT,
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_logs_created_at ON login_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_logs_email      ON login_logs (email);
CREATE INDEX IF NOT EXISTS idx_login_logs_success    ON login_logs (success);
