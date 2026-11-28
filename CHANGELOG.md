# Changelog

## v0.1.0 — Full Cloudflare Pages + D1 MVP (`avivashke/diginomadmedellin`)
- **Cloudflare Pages + D1 Foundation:** Next.js 15.5.2 + `@cloudflare/next-on-pages`, `wrangler.toml`, GitHub Actions CI + Cloudflare Pages deploy workflow.
- **Data Model & Seed:** 17-table Cloudflare D1 schema (`migrations/0001_init.sql`), Medellín + 6 neighborhoods, 10 categories, 15 approved + 1 pending provider, 3 relocation bundles, 3 demo accounts, 3 seeded bookings with messages & reviews.
- **Auth & Roles:** First-party Cloudflare D1 auth (PBKDF2 100k + HMAC cookie), email verification, magic link, forgot/reset password, account settings, JSON export, anonymizing deletion, strict role guards.
- **Marketplace & i18n:** EN/ES/HE UI with native Hebrew RTL, 6-filter search + 4 sorts, category & city SEO pages, provider profiles with JSON-LD, relocation bundles.
- **Provider & Admin Portals:** 3-step onboarding wizard with validated uploads, provider dashboard, admin approval queue with document previews, commission settings (12%), bundles/categories CRUD, KPI analytics, audit log.
- **Bookings, Escrow & Reviews:** Fixed bookings, custom quotes, message threads, escrow capture → release → dispute/refund, completed-booking-gated reviews.
- **WhatsApp & Notifications:** `/api/webhooks/whatsapp` with LLM + EN/ES/HE keyword routing, Resend email abstraction with Demo fallback.
- **Tests & Docs:** Vitest unit suite, Playwright E2E specs, ERD, Deployment Guide, Launch Playbook (EN/ES/HE), Backlog.
