-- Migration: 006_create_messages_notifications.sql
-- Created: 2026-03-27

BEGIN;

-- Chat rooms (one per WO)
CREATE TABLE IF NOT EXISTS chat_rooms (
  id            UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID  NOT NULL UNIQUE REFERENCES work_orders(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_room_wo ON chat_rooms(work_order_id);

-- Chat messages
CREATE TABLE IF NOT EXISTS messages (
  id          UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     UUID  NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  sender_id   UUID  NOT NULL REFERENCES users(id),
  body        TEXT  NOT NULL,
  msg_type    TEXT  NOT NULL DEFAULT 'text' CHECK (msg_type IN ('text','system','file')),
  file_url    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_msg_room    ON messages(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_msg_sender  ON messages(sender_id);

-- Message read receipts
CREATE TABLE IF NOT EXISTS message_reads (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id    UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  read_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, room_id)
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id           UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type   TEXT  NOT NULL,   -- 'wo_created','qt_submitted','qt_approved','qt_rejected','emergency','status_changed','waiting_parts','message'
  title        TEXT  NOT NULL,
  body         TEXT  NOT NULL,
  link         TEXT,             -- frontend route to navigate on click
  entity_id    UUID,             -- related WO/QT/message id
  entity_type  TEXT,
  read_at      TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_user    ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notif_unread  ON notifications(user_id) WHERE read_at IS NULL;

COMMIT;
