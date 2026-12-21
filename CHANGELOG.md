# Changelog

## Unreleased — Google OAuth (P1)
- Live Google sign-in with PKCE S256 (`/api/auth/google`, `/api/auth/google/callback`): existing profiles sign in by verified email, new users get a verified customer account. The flow stays disabled with a clear setup hint until `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are set.

## Unreleased — Escrow Auto-Release Cron (P0)
- Custody of held escrow is no longer manual-only: `POST /api/cron/release-escrow` releases every booking whose escrow is `held` and past its `auto_release_at` (default 14 days, `platform_settings.auto_release_days`), creating the provider payout and writing the audit log. Disputed bookings stay held for admin refund instead.
- Shared release logic in `src/lib/escrow/release.ts` is now used by both the cron sweep and the manual *release* action (`PATCH /api/bookings/[id]`), with a race guard so overlapping runs cannot pay twice.
- Daily Cloudflare Cron Trigger in `workers/escrow-cron/`; endpoint is protected by `CRON_SECRET` (Bearer or `X-Cron-Secret`) and answers 503 when unconfigured.
- New tests in `tests/escrow-auto-release.test.ts`.

## v0.1.0 — Full Cloudflare Pages + D1 MVP (`avivashke/diginomadmedellin`)
- **Cloudflare Pages + D1 Foundation:** Next.js 15.5.2 + `@cloudflare/next-on-pages`, `wrangler.toml`, GitHub Actions CI + Cloudflare Pages deploy workflow.
- **Data Model & Seed:** 17-table Cloudflare D1 schema (`migrations/0001_init.sql`), Medellín + 6 neighborhoods, 10 categories, 15 approved + 1 pending provider, 3 relocation bundles, 3 demo accounts, 3 seeded bookings with messages & reviews.
- **Auth & Roles:** First-party Cloudflare D1 auth (PBKDF2 100k + HMAC cookie), email verification, magic link, forgot/reset password, account settings, JSON export, anonymizing deletion, strict role guards.
- **Marketplace & i18n:** EN/ES/HE UI with native Hebrew RTL, 6-filter search + 4 sorts, category & city SEO pages, provider profiles with JSON-LD, relocation bundles.
- **Provider & Admin Portals:** 3-step onboarding wizard with validated uploads, provider dashboard, admin approval queue with document previews, commission settings (12%), bundles/categories CRUD, KPI analytics, audit log.
- **Bookings, Escrow & Reviews:** Fixed bookings, custom quotes, message threads, escrow capture → release → dispute/refund, completed-booking-gated reviews.
- **WhatsApp & Notifications:** `/api/webhooks/whatsapp` with LLM + EN/ES/HE keyword routing, Resend email abstraction with Demo fallback.
- **Tests & Docs:** Vitest unit suite, Playwright E2E specs, ERD, Deployment Guide, Launch Playbook (EN/ES/HE), Backlog.
