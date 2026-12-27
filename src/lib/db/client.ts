import { getRequestContext } from "@cloudflare/next-on-pages";
import { hashPassword } from "@/lib/auth/crypto";
import {
  SEED_BUNDLES,
  SEED_CATEGORIES,
  SEED_CITIES,
  SEED_NEIGHBORHOODS,
  SEED_PASSWORD_PLAIN,
  SEED_PROVIDERS,
} from "./seed-data";

export interface CloudflareEnv {
  DB?: D1Database;
  SESSION_SECRET?: string;
  NEXT_PUBLIC_APP_URL?: string;
  ADMIN_EMAIL?: string;
  ADMIN_SETUP_CODE?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_ENV?: string;
  PAYPAL_QUOTE_CHECKOUT_ENABLED?: string;
  PAYPAL_WEBHOOK_ENABLED?: string;
  PAYPAL_WEBHOOK_ID?: string;
  PAYPAL_WEBHOOK_VERIFY_STUB?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_APP_SECRET?: string;
  ALLOW_DEMO_AUTH_LINKS?: string;
  ENABLE_DEMO_SEED?: string;
  ALLOW_ADMIN_BOOTSTRAP?: string;
  CRON_SECRET?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  NOTIFICATION_QUEUE_ENABLED?: string;
}

export function getEnv(): CloudflareEnv {
  try {
    const ctx = getRequestContext();
    return (ctx?.env ?? {}) as unknown as CloudflareEnv;
  } catch {
    return process.env as unknown as CloudflareEnv;
  }
}

export function getEnvVar(key: keyof CloudflareEnv): string | undefined {
  const cfEnv = getEnv();
  const val = cfEnv[key];
  if (typeof val === "string" && val.length > 0) return val;
  const procVal = process.env[key];
  return procVal && procVal.length > 0 ? procVal : undefined;
}

export function getD1(): D1Database {
  const env = getEnv();
  if (!env.DB) {
    throw new Error(
      "Cloudflare D1 binding `DB` is not configured. Bind a D1 database named `DB` in Cloudflare Pages Settings -> Functions -> D1 database bindings (or wrangler.toml for local dev)."
    );
  }
  return env.DB;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','provider','admin')),
    full_name TEXT NOT NULL, preferred_language TEXT NOT NULL DEFAULT 'en',
    phone TEXT, email_verified INTEGER NOT NULL DEFAULT 0, deleted_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE, type TEXT NOT NULL, expires_at TEXT NOT NULL,
    used_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS cities (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'Colombia', active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS neighborhoods (
    id TEXT PRIMARY KEY, city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    slug TEXT NOT NULL, name TEXT NOT NULL, UNIQUE(city_id, slug)
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name_en TEXT NOT NULL, name_es TEXT NOT NULL,
    name_he TEXT NOT NULL, name_ru TEXT NOT NULL DEFAULT '', description_en TEXT NOT NULL,
    description_es TEXT NOT NULL DEFAULT '', description_he TEXT NOT NULL DEFAULT '',
    description_ru TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT 'briefcase',
    sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS providers (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, headline TEXT NOT NULL, bio TEXT NOT NULL,
    city_id TEXT NOT NULL REFERENCES cities(id), neighborhood_id TEXT NOT NULL REFERENCES neighborhoods(id),
    category_id TEXT NOT NULL REFERENCES categories(id), languages_json TEXT NOT NULL DEFAULT '["en","es"]',
    status TEXT NOT NULL DEFAULT 'pending', verified_badge INTEGER NOT NULL DEFAULT 0,
    response_time_hours INTEGER NOT NULL DEFAULT 4, starting_price_cents INTEGER NOT NULL DEFAULT 5000,
    rating_avg REAL NOT NULL DEFAULT 0, review_count INTEGER NOT NULL DEFAULT 0,
    availability_note TEXT NOT NULL DEFAULT 'Mon-Fri 9:00-18:00 COT', available INTEGER NOT NULL DEFAULT 1,
    whatsapp_phone TEXT, website_url TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS provider_documents (
    id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL, file_name TEXT NOT NULL, mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL, data_base64 TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    title TEXT NOT NULL, description TEXT NOT NULL, price_cents INTEGER NOT NULL,
    duration_label TEXT NOT NULL DEFAULT 'Fixed package', pricing_type TEXT NOT NULL DEFAULT 'fixed',
    active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS bundles (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title_en TEXT NOT NULL, title_es TEXT NOT NULL,
    title_he TEXT NOT NULL, title_ru TEXT NOT NULL DEFAULT '', description_en TEXT NOT NULL, description_es TEXT NOT NULL,
    description_he TEXT NOT NULL, description_ru TEXT NOT NULL DEFAULT '', city_id TEXT NOT NULL REFERENCES cities(id),
    price_cents INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, featured INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS bundle_items (
    id TEXT PRIMARY KEY, bundle_id TEXT NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
    label_en TEXT NOT NULL, label_es TEXT NOT NULL, label_he TEXT NOT NULL,
    label_ru TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES profiles(id),
    provider_id TEXT REFERENCES providers(id), service_id TEXT REFERENCES services(id),
    bundle_id TEXT REFERENCES bundles(id), booking_type TEXT NOT NULL DEFAULT 'booking',
    title TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', preferred_date TEXT,
    amount_cents INTEGER NOT NULL DEFAULT 0, commission_rate_bps INTEGER NOT NULL DEFAULT 1200,
    platform_fee_cents INTEGER NOT NULL DEFAULT 0, provider_payout_cents INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'requested', escrow_status TEXT NOT NULL DEFAULT 'unpaid',
    auto_release_at TEXT, completed_at TEXT,
    paypal_order_id TEXT, paypal_capture_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL REFERENCES profiles(id), body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY, booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL REFERENCES profiles(id),
    provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL, comment TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    provider_name TEXT NOT NULL DEFAULT 'mock', external_id TEXT NOT NULL,
    amount_cents INTEGER NOT NULL, platform_fee_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'captured',
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS payouts (
    id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    provider_id TEXT NOT NULL REFERENCES providers(id), amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', external_id TEXT, paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS platform_settings (
    key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY, actor_id TEXT, action TEXT NOT NULL, entity_type TEXT NOT NULL,
    entity_id TEXT, metadata_json TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  // Deliberately absent: the app writes no rows to this queue.
  // Enqueue-only rows are created by migration 0004 on remote D1.
  `CREATE TABLE IF NOT EXISTS lead_inquiries (
    id TEXT PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL, whatsapp_phone TEXT,
    provider_id TEXT REFERENCES providers(id), service_id TEXT REFERENCES services(id),
    bundle_id TEXT REFERENCES bundles(id), inquiry_type TEXT NOT NULL DEFAULT 'quote',
    title TEXT NOT NULL, notes TEXT NOT NULL, preferred_date TEXT,
    locale TEXT NOT NULL DEFAULT 'en', status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
];

let bootstrapped = false;

export async function ensureDatabaseReady(): Promise<D1Database> {
  const db = getD1();
  if (bootstrapped) return db;

  // 1. Ensure schema exists
  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));

  // 2. Check if already seeded (only seed demo users when explicitly opted-in or outside production)
  const existing = await db.prepare("SELECT COUNT(*) as cnt FROM categories").first<{ cnt: number }>();
  const allowDemoSeed =
    process.env.NODE_ENV !== "production" || getEnvVar("ENABLE_DEMO_SEED") === "true";
  if ((existing?.cnt ?? 0) === 0) {
    const randomSeedPw = Array.from(crypto.getRandomValues(new Uint8Array(24)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const pwHash = await hashPassword(allowDemoSeed ? SEED_PASSWORD_PLAIN : randomSeedPw);
    const statements: D1PreparedStatement[] = [];

    // Platform settings
    statements.push(
      db.prepare("INSERT OR IGNORE INTO platform_settings (key, value) VALUES (?, ?)").bind("commission_rate_bps", "1200"),
      db.prepare("INSERT OR IGNORE INTO platform_settings (key, value) VALUES (?, ?)").bind("auto_release_days", "14")
    );

    // Cities & Neighborhoods
    for (const c of SEED_CITIES) {
      statements.push(
        db.prepare("INSERT OR IGNORE INTO cities (id, slug, name, country, active) VALUES (?, ?, ?, ?, ?)")
          .bind(c.id, c.slug, c.name, c.country, c.active)
      );
    }
    for (const n of SEED_NEIGHBORHOODS) {
      statements.push(
        db.prepare("INSERT OR IGNORE INTO neighborhoods (id, city_id, slug, name) VALUES (?, ?, ?, ?)")
          .bind(n.id, n.city_id, n.slug, n.name)
      );
    }

    // Categories
    for (const cat of SEED_CATEGORIES) {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO categories (id, slug, name_en, name_es, name_he, name_ru, description_en, description_es, description_he, description_ru, icon, sort_order, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)"
          )
          .bind(cat.id, cat.slug, cat.name_en, cat.name_es, cat.name_he, cat.name_ru, cat.description_en, cat.description_es, cat.description_he, cat.description_ru, cat.icon, cat.sort_order)
      );
    }

    // Ensure website_url column exists on upgraded D1 databases
    try {
      await db.prepare("ALTER TABLE providers ADD COLUMN website_url TEXT").run();
    } catch {
      // Column already exists
    }

    // Real Medellín Providers + Services
    for (const p of SEED_PROVIDERS) {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified) VALUES (?, ?, ?, 'provider', ?, ?, 1)"
          )
          .bind(p.userId, p.email, pwHash, p.fullName, p.languages[0] === "he" ? "he" : "en"),
        db
          .prepare(
            `INSERT OR IGNORE INTO providers (
              id, user_id, slug, display_name, headline, bio, city_id, neighborhood_id, category_id,
              languages_json, status, verified_badge, response_time_hours, starting_price_cents,
              rating_avg, review_count, availability_note, available, whatsapp_phone, website_url
            ) VALUES (?, ?, ?, ?, ?, ?, 'city_medellin', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
          )
          .bind(
            p.id,
            p.userId,
            p.slug,
            p.displayName,
            p.headline,
            p.bio,
            p.neighborhoodId,
            p.categoryId,
            JSON.stringify(p.languages),
            p.status,
            p.status === "approved" ? 1 : 0,
            p.responseHours,
            p.startingPriceCents,
            p.ratingAvg,
            p.reviewCount,
            p.availabilityNote,
            p.whatsappPhone ?? null,
            p.websiteUrl ?? null
          )
      );

      p.services.forEach((s, idx) => {
        statements.push(
          db
            .prepare(
              "INSERT OR IGNORE INTO services (id, provider_id, title, description, price_cents, duration_label, pricing_type, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)"
            )
            .bind(`svc_${p.id}_${idx + 1}`, p.id, s.title, s.description, s.priceCents, s.durationLabel, s.pricingType)
        );
      });
    }

    // Bundles
    for (const b of SEED_BUNDLES) {
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO bundles (
              id, slug, title_en, title_es, title_he, title_ru, description_en, description_es, description_he, description_ru,
              city_id, price_cents, active, featured
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
          )
          .bind(
            b.id,
            b.slug,
            b.title_en,
            b.title_es,
            b.title_he,
            b.title_ru,
            b.description_en,
            b.description_es,
            b.description_he,
            b.description_ru,
            b.city_id,
            b.price_cents,
            b.featured
          )
      );
      b.items.forEach((it, idx) => {
        statements.push(
          db
            .prepare(
              "INSERT OR IGNORE INTO bundle_items (id, bundle_id, label_en, label_es, label_he, label_ru, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)"
            )
            .bind(`bi_${b.id}_${idx + 1}`, b.id, it.en, it.es, it.he, it.ru, idx + 1)
        );
      });
    }

    // Run in chunks of 40 to stay well within D1 batch limits
    for (let i = 0; i < statements.length; i += 40) {
      await db.batch(statements.slice(i, i + 40));
    }
  }

  // 3. Localized content columns (ES/HE/RU descriptions, RU names) on upgraded
  // databases + idempotent sync of platform-owned localized strings from the
  // seed data, so existing rows gain the new translations without a reseed.
  const newColumns: Array<[string, string]> = [
    ["categories", "name_ru TEXT NOT NULL DEFAULT ''"],
    ["categories", "description_es TEXT NOT NULL DEFAULT ''"],
    ["categories", "description_he TEXT NOT NULL DEFAULT ''"],
    ["categories", "description_ru TEXT NOT NULL DEFAULT ''"],
    ["bundles", "title_ru TEXT NOT NULL DEFAULT ''"],
    ["bundles", "description_ru TEXT NOT NULL DEFAULT ''"],
    ["bundle_items", "label_ru TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [table, columnDef] of newColumns) {
    const columnName = columnDef.split(" ")[0];
    try {
      await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`).run();
    } catch {
      // Column already exists
    }
    void columnName;
  }
  const syncStatements: D1PreparedStatement[] = [];
  for (const cat of SEED_CATEGORIES) {
    syncStatements.push(
      db
        .prepare(
          "UPDATE categories SET name_ru = ?, description_es = ?, description_he = ?, description_ru = ? WHERE id = ?"
        )
        .bind(cat.name_ru, cat.description_es, cat.description_he, cat.description_ru, cat.id)
    );
  }
  for (const b of SEED_BUNDLES) {
    syncStatements.push(
      db
        .prepare("UPDATE bundles SET title_ru = ?, description_ru = ? WHERE id = ?")
        .bind(b.title_ru, b.description_ru, b.id)
    );
    b.items.forEach((it, idx) => {
      syncStatements.push(
        db
          .prepare("UPDATE bundle_items SET label_ru = ? WHERE id = ?")
          .bind(it.ru, `bi_${b.id}_${idx + 1}`)
      );
    });
  }
  // Honesty fix: a seeded provider headline carried a "5.0★" rating claim
  // although the platform has no reviews yet. Strip the claim wherever found.
  syncStatements.push(
    db
      .prepare("UPDATE providers SET headline = REPLACE(headline, '5.0★ ', '') WHERE headline LIKE '5.0★%'")
      .bind()
  );
  for (let i = 0; i < syncStatements.length; i += 40) {
    await db.batch(syncStatements.slice(i, i + 40));
  }

  // Provision owner admin only when explicitly enabled via ALLOW_ADMIN_BOOTSTRAP=true
  const adminEmail = getEnvVar("ADMIN_EMAIL")?.trim().toLowerCase();
  if (
    getEnvVar("ALLOW_ADMIN_BOOTSTRAP") === "true" &&
    adminEmail &&
    adminEmail.includes("@")
  ) {
    const existingAdmin = await db
      .prepare("SELECT id FROM profiles WHERE email = ?")
      .bind(adminEmail)
      .first<{ id: string }>();
    if (!existingAdmin) {
      await db
        .prepare(
          "INSERT OR IGNORE INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified) VALUES (?, ?, 'UNCLAIMED', 'admin', 'Platform Admin', 'he', 1)"
        )
        .bind(`user_owner_${adminEmail.replace(/[^a-z0-9]/g, "")}`, adminEmail)
        .run();
    }
  }

  bootstrapped = true;
  return db;
}
