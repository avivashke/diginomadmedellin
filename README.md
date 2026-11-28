# NomadHub Colombia

Two-sided marketplace connecting foreigners (digital nomads, expats, long-term tourists, Israelis relocating) with verified local service providers in **Medellín, Colombia** — architected for multi-city expansion (Bogotá, Cartagena, Cali).

**100% Cloudflare-native stack:** deployed on **Cloudflare Pages** with **Cloudflare D1** (SQLite at the edge). Zero Supabase dependency.

## Key Features
- **Trilingual UI (`EN` / `ES` / `HE`)** with native **Hebrew RTL** (`dir="rtl"`)
- **Verified Medellín Directory**: 10 categories, 6 neighborhoods (El Poblado, Laureles, Envigado, Belén, Sabaneta, Centro), 15 approved providers + 1 pending application
- **6 Search Filters & 4 Sort Modes**: keyword, category, neighborhood, language spoken, max USD price, minimum rating
- **First-Party Cloudflare D1 Auth**: PBKDF2-SHA256 (100k iterations, workerd-compatible), HMAC-SHA256 signed HTTP-only cookies, email verification, magic link, forgot/reset password, role guards (`customer`, `provider`, `admin`), JSON data export, anonymizing deletion
- **Provider Onboarding & Dashboard**: 3-step wizard with validated document upload (PDF/JPG/PNG, 5 MB cap), profile & availability editor, services CRUD, earnings overview
- **Admin Control Center**: provider approval queue with document previews, commission rate setting (default 12%), categories & relocation bundles CRUD, GMV/revenue/escrow KPIs, audit log
- **Bookings, Quotes & Escrow**: fixed-price bookings, custom quotes, relocation concierge bundles, message threads, 12% commission split, escrow capture → release (14-day auto-release rule) → dispute/refund, completed-booking-gated reviews
- **Payments Abstraction**: `PaymentProvider` interface with `MockPaymentProvider` (labeled clearly when Stripe keys absent) and `StripeConnectProvider` (extensible for Wompi/PayU)
- **WhatsApp Webhook**: `/api/webhooks/whatsapp` with Meta verification challenge and OpenAI LLM + EN/ES/HE keyword category routing

## Quick Start (Local Development)

```bash
npm install
cp .env.example .dev.vars
npm run seed
npm run db:migrate:local
npm run dev
```

## Build & Verify for Cloudflare Pages

```bash
npm run lint
npm run typecheck
npm run test
npm run pages:build
```

## Deploy to Cloudflare Pages + Cloudflare D1

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the 3-minute Cloudflare Dashboard Git integration guide (or GitHub Actions automated deploy).

## Documentation
- [`DECISIONS.md`](DECISIONS.md) — Architecture & Cloudflare Pages/D1 decisions
- [`CHANGELOG.md`](CHANGELOG.md) — Phase-by-phase release log
- [`docs/ERD.md`](docs/ERD.md) — Mermaid Entity-Relationship Diagram (17 D1 tables)
- [`docs/ROUTES.md`](docs/ROUTES.md) — Page & API route reference
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Cloudflare Pages + D1 deployment guide
- [`docs/LAUNCH_PLAYBOOK.md`](docs/LAUNCH_PLAYBOOK.md) — First 30 providers + EN/ES/HE outreach scripts
- [`docs/BACKLOG.md`](docs/BACKLOG.md) — Prioritized post-MVP roadmap
