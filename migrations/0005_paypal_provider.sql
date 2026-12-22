-- Migration 0005: allow provider_name 'paypal' on payments.
-- SQLite cannot change a CHECK constraint in place, so rebuild the table and
-- copy every existing row. No table references payments, so a plain drop is safe.
CREATE TABLE payments_new (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  provider_name TEXT NOT NULL DEFAULT 'mock' CHECK (provider_name IN ('mock', 'stripe_connect', 'wompi', 'paypal')),
  external_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  platform_fee_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'captured' CHECK (status IN ('pending', 'captured', 'released', 'refunded')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO payments_new (
  id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents, status, created_at, updated_at
)
SELECT id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents, status, created_at, updated_at
FROM payments;

DROP TABLE payments;
ALTER TABLE payments_new RENAME TO payments;
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
