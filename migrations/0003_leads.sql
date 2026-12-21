-- Migration 0003: Guest lead inquiries table & honest zero-baseline for unreviewed providers
CREATE TABLE IF NOT EXISTS lead_inquiries (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp_phone TEXT,
  provider_id TEXT REFERENCES providers(id),
  service_id TEXT REFERENCES services(id),
  bundle_id TEXT REFERENCES bundles(id),
  inquiry_type TEXT NOT NULL DEFAULT 'quote' CHECK (inquiry_type IN ('quote', 'booking', 'bundle')),
  title TEXT NOT NULL,
  notes TEXT NOT NULL,
  preferred_date TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'converted', 'closed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lead_inquiries_status ON lead_inquiries(status, created_at);

-- Ensure provider ratings strictly reflect actual completed-booking reviews on ColomBase
UPDATE providers
SET rating_avg = 0, review_count = 0
WHERE id NOT IN (SELECT DISTINCT provider_id FROM reviews);
