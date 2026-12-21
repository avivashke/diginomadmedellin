# ColomBase — Verified Expat & Digital Nomad Services Marketplace

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Cloudflare%20Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://colombase.pages.dev)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-Pages%20%2B%20D1-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Playwright](https://img.shields.io/badge/Tested%20with-Playwright%20%2B%20Vitest-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)

A full-stack, trilingual (**English / Spanish / Hebrew RTL**) two-sided marketplace connecting international travelers, digital nomads, and relocating expats with verified local service providers in **Medellín, Colombia** — architected for multi-city expansion (Bogotá, Cartagena, Cali) on a **100% Cloudflare-native edge stack (Pages + D1)**.

**Live Marketplace:** [colombase.pages.dev](https://colombase.pages.dev)

---

## Key Features

- **Trilingual UI (`EN` / `ES` / `HE`):** Full localization including native Hebrew right-to-left (`dir="rtl"`) layout support.
- **Verified Directory & Discovery:** 10 service categories, 6 Medellín neighborhoods (El Poblado, Laureles, Envigado, Belén, Sabaneta, Centro), 6 search filters, and 4 sort modes (keyword, category, neighborhood, spoken language, max USD price, minimum rating).
- **First-Party Cloudflare D1 Auth:** `PBKDF2-SHA256` password hashing (100k iterations, `workerd`-compatible), `HMAC-SHA256` signed `HttpOnly` cookies, email verification, magic links, password reset, RBAC (`customer`, `provider`, `admin`), GDPR JSON data export, and anonymizing account deletion.
- **Provider Onboarding & Dashboard:** 3-step onboarding wizard with validated verification uploads (PDF/JPG/PNG, 5 MB limit), availability & profile editor, service listings CRUD, and earnings dashboard.
- **Bookings, Quotes & Escrow Engine:** Fixed-price bookings, custom quotes, relocation concierge bundles, message threads, 12% commission split, escrow capture → 14-day auto-release → dispute/refund flow, and completed-booking-gated reviews.
- **Payments:** PayPal Orders v2 checkout in USD (sandbox first, then live) when `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` are set. Otherwise the site uses `direct_quote` mode: free quote requests, no real money moves. Mock payments are disabled. Stripe Connect and Wompi/PayU are not wired to checkout.
- **Admin Control Center:** Provider approval queue with document previews, configurable commission rates, category & bundle management, GMV/revenue/escrow KPIs, and audit logs.
- **WhatsApp Concierge Webhook:** `/api/webhooks/whatsapp` with Meta verification challenge and trilingual LLM + keyword intent routing.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15, React 19, TypeScript 5.7, Tailwind CSS, Zod |
| Edge Runtime & DB | Cloudflare Pages (`@cloudflare/next-on-pages`), Cloudflare D1 (17 SQLite tables) |
| Testing | Vitest (unit/API) + Playwright (end-to-end) |
| Architecture Docs | ADRs (`DECISIONS.md`), Mermaid ERD (`docs/ERD.md`), API reference (`docs/ROUTES.md`) |

---

## Quick Start (Local Development)

```bash
npm install
cp .env.example .dev.vars
npm run seed
npm run db:migrate:local
npm run dev
```

### Verification & Edge Build

```bash
npm run lint
npm run typecheck
npm run test                     # Vitest unit & integration suite
npm run test:e2e                 # Playwright E2E suite
npm run pages:build              # Build for Cloudflare Pages edge runtime
```

---

## Documentation

- [`DECISIONS.md`](./DECISIONS.md) — Architecture Decision Records (Cloudflare Pages + D1)
- [`CHANGELOG.md`](./CHANGELOG.md) — Phase-by-phase release log
- [`docs/ERD.md`](./docs/ERD.md) — Entity-Relationship Diagram (17 D1 tables)
- [`docs/ROUTES.md`](./docs/ROUTES.md) — Complete page & API route reference
- [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) — Cloudflare Pages + D1 deployment walkthrough
- [`docs/LAUNCH_PLAYBOOK.md`](./docs/LAUNCH_PLAYBOOK.md) — Go-to-market & trilingual outreach scripts
- [`docs/BACKLOG.md`](./docs/BACKLOG.md) — Prioritized post-MVP roadmap

---

## License

This project is licensed under the [MIT License](./LICENSE).
