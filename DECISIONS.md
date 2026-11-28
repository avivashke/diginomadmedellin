# Architecture & Technical Decisions

## 1. Hosting: Cloudflare Pages (`@cloudflare/next-on-pages`)
- **Decision:** Target **Cloudflare Pages** directly via `@cloudflare/next-on-pages@1.13.16` with `next@15.5.2` and `export const runtime = "edge"` on all dynamic routes and API endpoints.
- **Why:** The user explicitly requested deployment as a **Cloudflare Page** directly from `avivashke/diginomadmedellin` (not Freebuff). Cloudflare Pages supports zero-config Git auto-deploys (`npx @cloudflare/next-on-pages@1` → `.vercel/output/static`) and native D1 bindings.

## 2. Database: Pure Cloudflare D1 (Zero Supabase Dependency)
- **Decision:** Use **Cloudflare D1** (SQLite at the edge, bound as `DB`) as the single source of truth for all 17 tables, including authentication, profiles, providers, documents, bookings, messages, payments, payouts, reviews, and audit logs.
- **Why:** Eliminates external database latency, keeps infrastructure 100% inside Cloudflare's free tier, and removes any Supabase account or sync complexity.
- **Auto-Bootstrap:** `ensureDatabaseReady()` in `src/lib/db/client.ts` idempotently ensures schema and seeds Medellín data on first request, in addition to standard `migrations/0001_init.sql` for `wrangler d1 migrations apply`.

## 3. Authentication & Password Hashing on `workerd`
- **Decision:** First-party Edge auth using Web Crypto API (`PBKDF2-SHA256` with **100,000 iterations** + `HMAC-SHA256` signed HTTP-only `nomadhub_session` cookie).
- **Why:** Cloudflare `workerd` caps PBKDF2 at 100,000 iterations. Using Web Crypto avoids Node-only native modules (`bcrypt`/`argon2`) while remaining cryptographically strong and fast at the edge.
- **Role Security:** Every protected route and API endpoint checks the live `profiles.role` row in D1; `admin` can never be self-assigned via signup.

## 4. Payments & Escrow Abstraction
- **Decision:** Place all payment operations behind `PaymentProvider` (`src/lib/payments/index.ts`) with `MockPaymentProvider` (auto-selected and visibly labeled when `STRIPE_SECRET_KEY` is absent) and `StripeConnectProvider` (live/test REST API compatible with Edge fetch).
- **Why:** Allows full end-to-end demoing today and clean future addition of **Wompi** or **PayU** for Colombian pesos (COP).

## 5. Document Uploads
- **Decision:** Store validated onboarding documents (MIME allowlist + 5 MB cap) as base64 in D1 `provider_documents` for MVP, with a clear migration path to **Cloudflare R2** signed URLs post-MVP.
