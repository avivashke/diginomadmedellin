-- Migration 0004: Dry-run notification queue (request-only, live sends off)
-- Rows are rendered from a template and stored only. Nothing in this queue is
-- sent to any external service while status = 'dry_run'.
CREATE TABLE IF NOT EXISTS notification_queue (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'whatsapp')),
  recipient_role TEXT NOT NULL DEFAULT 'provider' CHECK (recipient_role IN ('provider', 'customer', 'admin')),
  recipient_email TEXT,
  template_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'dry_run' CHECK (status IN ('dry_run', 'queued', 'sent', 'failed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notification_queue_status ON notification_queue(status, created_at);
CREATE INDEX IF NOT EXISTS idx_notification_queue_booking ON notification_queue(booking_id);
