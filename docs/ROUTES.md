# Routes & API Overview

All page routes are localized under `/{locale}` where `locale` is `en`, `es`, or `he` (Hebrew renders with `dir="rtl"`).

## Public Pages
- `/{locale}` — Landing page (hero, 10 categories, featured pros, bundles, trust, FAQ)
- `/{locale}/providers` — Search & directory (6 filters + 4 sorts)
- `/{locale}/providers/[slug]` — Provider profile, services, reviews, JSON-LD, booking/quote panel
- `/{locale}/categories/[slug]` — SEO category landing page
- `/{locale}/cities/[slug]` — SEO city directory (Medellín + neighborhoods)
- `/{locale}/bundles` — Fixed-price relocation concierge packages
- `/{locale}/legal/terms` — Draft Terms of Service
- `/{locale}/legal/privacy` — Draft Privacy Policy

## Auth & Protected Portals
- `/{locale}/auth/login` — Login, magic link, Google OAuth info, 1-click D1 demo accounts
- `/{locale}/auth/signup` — Customer / Provider registration + email verification
- `/{locale}/auth/forgot-password` & `/{locale}/auth/reset-password`
- `/{locale}/dashboard` — Customer dashboard (bookings, quotes, escrow, payment history)
- `/{locale}/bookings/[id]` — Message thread, quote acceptance, escrow capture/release/dispute, completed-booking review
- `/{locale}/provider` — Provider dashboard (earnings, incoming bookings, profile & services CRUD)
- `/{locale}/provider/onboarding` — 3-step verification wizard + document upload
- `/{locale}/admin` — Admin control center (approval queue, documents, 12% commission, bundles/categories CRUD, KPIs, audit log)
- `/{locale}/settings` — Profile editor, password change, JSON data export, anonymizing deletion

## API Endpoints (Cloudflare Pages Edge Runtime)
- `GET /api/health` — D1 connectivity & seed counts
- `GET /api/auth/google` — Google OAuth start (PKCE; `?format=json` probe for the login button)
- `GET /api/auth/google/callback` — Google OAuth callback (creates/signs session)
- `GET|POST /api/cron/release-escrow` — Escrow auto-release sweep (Bearer `CRON_SECRET` or admin session; GET previews due bookings, POST releases them)
- `POST /api/auth/login`, `/api/auth/signup`, `/api/auth/logout`, `/api/auth/token`, `/api/auth/reset-password`
- `GET /api/auth/verify` — Email verification & magic link login
- `GET|PATCH|DELETE /api/account` — JSON export, profile/password update, anonymizing delete
- `POST /api/provider/onboarding`, `/api/provider/profile`
- `POST /api/bookings` — Create booking / quote / bundle with escrow capture
- `POST|PATCH /api/bookings/[id]` — Messages & escrow state transitions
- `POST /api/reviews` — Verified review (completed bookings only)
- `POST /api/admin` — Provider approval, commission %, bundles, categories
- `GET|POST /api/webhooks/whatsapp` — Meta verification & LLM/keyword provider routing
- `GET /sitemap.xml`, `/robots.txt`
