import { ensureDatabaseReady } from "./client";
import type {
  BookingRow,
  BundleItemRow,
  BundleRow,
  BundleWithItems,
  CategoryRow,
  CityRow,
  MessageRow,
  NeighborhoodRow,
  ProviderDocumentRow,
  ProviderWithJoins,
  ReviewRow,
  ServiceRow,
} from "./types";
import { generateId } from "@/lib/utils";

function hydrateProvider(row: Omit<ProviderWithJoins, "languages">): ProviderWithJoins {
  let languages: string[] = ["en", "es"];
  try {
    const parsed = JSON.parse(row.languages_json);
    if (Array.isArray(parsed)) languages = parsed;
  } catch {
    // keep default
  }
  return { ...row, languages };
}

export async function listCategories(): Promise<CategoryRow[]> {
  const db = await ensureDatabaseReady();
  const res = await db
    .prepare("SELECT * FROM categories WHERE active = 1 ORDER BY sort_order ASC")
    .all<CategoryRow>();
  return res.results ?? [];
}

export async function listNeighborhoods(citySlug = "medellin"): Promise<NeighborhoodRow[]> {
  const db = await ensureDatabaseReady();
  const res = await db
    .prepare(
      `SELECT n.* FROM neighborhoods n
       JOIN cities c ON c.id = n.city_id
       WHERE c.slug = ?
       ORDER BY n.name ASC`
    )
    .bind(citySlug)
    .all<NeighborhoodRow>();
  return res.results ?? [];
}

export async function listCities(): Promise<CityRow[]> {
  const db = await ensureDatabaseReady();
  const res = await db.prepare("SELECT * FROM cities ORDER BY active DESC, name ASC").all<CityRow>();
  return res.results ?? [];
}

export interface ProviderSearchFilters {
  q?: string;
  category?: string;
  neighborhood?: string;
  language?: string;
  maxPriceUsd?: number;
  minRating?: number;
  sort?: "recommended" | "rating" | "price_asc" | "response";
  city?: string;
}

export async function searchProviders(filters: ProviderSearchFilters = {}): Promise<ProviderWithJoins[]> {
  const db = await ensureDatabaseReady();
  const clauses: string[] = ["p.status = 'approved'"];
  const params: unknown[] = [];

  if (filters.city) {
    clauses.push("ci.slug = ?");
    params.push(filters.city);
  }
  if (filters.category) {
    clauses.push("cat.slug = ?");
    params.push(filters.category);
  }
  if (filters.neighborhood) {
    clauses.push("nb.slug = ?");
    params.push(filters.neighborhood);
  }
  if (filters.language) {
    clauses.push("p.languages_json LIKE ?");
    params.push(`%"${filters.language}"%`);
  }
  if (filters.maxPriceUsd && Number.isFinite(filters.maxPriceUsd)) {
    clauses.push("p.starting_price_cents <= ?");
    params.push(Math.round(filters.maxPriceUsd * 100));
  }
  if (filters.minRating && Number.isFinite(filters.minRating)) {
    clauses.push("p.rating_avg >= ?");
    params.push(filters.minRating);
  }
  if (filters.q && filters.q.trim().length > 0) {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    clauses.push(
      "(LOWER(p.display_name) LIKE ? OR LOWER(p.headline) LIKE ? OR LOWER(p.bio) LIKE ? OR LOWER(cat.name_en) LIKE ? OR LOWER(cat.name_es) LIKE ? OR LOWER(cat.name_he) LIKE ? OR LOWER(cat.name_ru) LIKE ?)"
    );
    params.push(like, like, like, like, like, like, like);
  }

  let orderBy = "p.verified_badge DESC, p.rating_avg DESC, p.review_count DESC";
  if (filters.sort === "rating") orderBy = "p.rating_avg DESC, p.review_count DESC";
  if (filters.sort === "price_asc") orderBy = "p.starting_price_cents ASC";
  if (filters.sort === "response") orderBy = "p.response_time_hours ASC, p.rating_avg DESC";

  const sql = `
    SELECT p.*,
      cat.slug AS category_slug, cat.name_en AS category_name_en,
      cat.name_es AS category_name_es, cat.name_he AS category_name_he,
      cat.name_ru AS category_name_ru,
      ci.name AS city_name, ci.slug AS city_slug,
      nb.name AS neighborhood_name, nb.slug AS neighborhood_slug
    FROM providers p
    JOIN categories cat ON cat.id = p.category_id
    JOIN cities ci ON ci.id = p.city_id
    JOIN neighborhoods nb ON nb.id = p.neighborhood_id
    WHERE ${clauses.join(" AND ")}
    ORDER BY ${orderBy}
  `;

  const res = await db.prepare(sql).bind(...params).all<Omit<ProviderWithJoins, "languages">>();
  return (res.results ?? []).map(hydrateProvider);
}

export async function getProviderBySlug(slug: string): Promise<{
  provider: ProviderWithJoins;
  services: ServiceRow[];
  reviews: ReviewRow[];
} | null> {
  const db = await ensureDatabaseReady();
  const row = await db
    .prepare(
      `SELECT p.*,
        cat.slug AS category_slug, cat.name_en AS category_name_en,
        cat.name_es AS category_name_es, cat.name_he AS category_name_he,
      cat.name_ru AS category_name_ru,
        ci.name AS city_name, ci.slug AS city_slug,
        nb.name AS neighborhood_name, nb.slug AS neighborhood_slug
       FROM providers p
       JOIN categories cat ON cat.id = p.category_id
       JOIN cities ci ON ci.id = p.city_id
       JOIN neighborhoods nb ON nb.id = p.neighborhood_id
       WHERE p.slug = ?`
    )
    .bind(slug)
    .first<Omit<ProviderWithJoins, "languages">>();

  if (!row) return null;

  const [servicesRes, reviewsRes] = await Promise.all([
    db
      .prepare("SELECT * FROM services WHERE provider_id = ? AND active = 1 ORDER BY price_cents ASC")
      .bind(row.id)
      .all<ServiceRow>(),
    db
      .prepare(
        `SELECT r.*, pr.full_name AS customer_name
         FROM reviews r
         JOIN profiles pr ON pr.id = r.customer_id
         WHERE r.provider_id = ?
         ORDER BY r.created_at DESC`
      )
      .bind(row.id)
      .all<ReviewRow>(),
  ]);

  return {
    provider: hydrateProvider(row),
    services: servicesRes.results ?? [],
    reviews: reviewsRes.results ?? [],
  };
}

export async function listBundles(onlyActive = true): Promise<BundleWithItems[]> {
  const db = await ensureDatabaseReady();
  const bundlesRes = await db
    .prepare(
      onlyActive
        ? "SELECT * FROM bundles WHERE active = 1 ORDER BY featured DESC, price_cents ASC"
        : "SELECT * FROM bundles ORDER BY created_at DESC"
    )
    .all<BundleRow>();
  const itemsRes = await db
    .prepare("SELECT * FROM bundle_items ORDER BY sort_order ASC")
    .all<BundleItemRow>();

  const itemsByBundle = new Map<string, BundleItemRow[]>();
  for (const item of itemsRes.results ?? []) {
    const arr = itemsByBundle.get(item.bundle_id) ?? [];
    arr.push(item);
    itemsByBundle.set(item.bundle_id, arr);
  }

  return (bundlesRes.results ?? []).map((b) => ({
    ...b,
    items: itemsByBundle.get(b.id) ?? [],
  }));
}

export async function getAutoReleaseDays(): Promise<number> {
  const db = await ensureDatabaseReady();
  const row = await db
    .prepare("SELECT value FROM platform_settings WHERE key = 'auto_release_days'")
    .first<{ value: string }>();
  const parsed = parseInt(row?.value ?? "14", 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 60 ? parsed : 14;
}

export async function getCommissionRateBps(): Promise<number> {
  const db = await ensureDatabaseReady();
  const row = await db
    .prepare("SELECT value FROM platform_settings WHERE key = 'commission_rate_bps'")
    .first<{ value: string }>();
  const parsed = parseInt(row?.value ?? "1200", 10);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 5000 ? parsed : 1200;
}

export async function logAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata?: Record<string, unknown>
): Promise<void> {
  const db = await ensureDatabaseReady();
  await db
    .prepare(
      "INSERT INTO audit_log (id, actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .bind(generateId("aud"), actorId, action, entityType, entityId, metadata ? JSON.stringify(metadata) : null)
    .run();
}

export interface BookingDetail extends BookingRow {
  customer_name: string;
  customer_email: string;
  provider_name: string | null;
  provider_slug: string | null;
  provider_user_id: string | null;
  messages: MessageRow[];
  has_review: boolean;
}

export async function getBookingDetail(bookingId: string): Promise<BookingDetail | null> {
  const db = await ensureDatabaseReady();
  const row = await db
    .prepare(
      `SELECT b.*,
        cu.full_name AS customer_name, cu.email AS customer_email,
        p.display_name AS provider_name, p.slug AS provider_slug, p.user_id AS provider_user_id
       FROM bookings b
       JOIN profiles cu ON cu.id = b.customer_id
       LEFT JOIN providers p ON p.id = b.provider_id
       WHERE b.id = ?`
    )
    .bind(bookingId)
    .first<Omit<BookingDetail, "messages" | "has_review">>();
  if (!row) return null;

  const [msgRes, revRow] = await Promise.all([
    db
      .prepare(
        `SELECT m.*, pr.full_name AS sender_name, pr.role AS sender_role
         FROM messages m
         JOIN profiles pr ON pr.id = m.sender_id
         WHERE m.booking_id = ?
         ORDER BY m.created_at ASC`
      )
      .bind(bookingId)
      .all<MessageRow>(),
    db.prepare("SELECT id FROM reviews WHERE booking_id = ?").bind(bookingId).first<{ id: string }>(),
  ]);

  return {
    ...row,
    messages: msgRes.results ?? [],
    has_review: Boolean(revRow),
  };
}

export async function listProviderDocuments(providerId: string): Promise<ProviderDocumentRow[]> {
  const db = await ensureDatabaseReady();
  const res = await db
    .prepare("SELECT * FROM provider_documents WHERE provider_id = ? ORDER BY uploaded_at DESC")
    .bind(providerId)
    .all<ProviderDocumentRow>();
  return res.results ?? [];
}
