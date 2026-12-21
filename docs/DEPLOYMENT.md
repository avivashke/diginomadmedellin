# Deploying NomadHub Colombia to Cloudflare Pages + Cloudflare D1

This project runs **100% on Cloudflare Pages + Cloudflare D1** (zero Supabase, zero Freebuff).

---

## Option A: Cloudflare Pages Git Integration (Recommended — 3 minutes)

1. **Create the Cloudflare D1 Database**
   - Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Storage & Databases → D1 SQL Database → Create**.
   - Name it `nomadhub-db` (region: automatic / Americas).
   - *(Optional)* Copy the Database ID into `wrangler.toml`, or bind it directly in step 3 below.

2. **Connect GitHub Repo to Cloudflare Pages**
   - Go to **Workers & Pages → Create → Pages → Connect to Git**.
   - Select repository **`avivashke/diginomadmedellin`**, branch **`main`**.
   - Build settings:
     - **Framework preset:** `Next.js`
     - **Build command:** `npx @cloudflare/next-on-pages@1`
     - **Build output directory:** `.vercel/output/static`
     - **Node.js version env var:** `NODE_VERSION` = `22`

3. **Bind D1 & Compatibility Flag**
   - In your new Pages project → **Settings → Functions**:
     - **Compatibility flags** (Production & Preview): add `nodejs_compat`
     - **Compatibility date:** `2025-01-01`
     - **D1 database bindings:** Variable name = **`DB`** → select **`nomadhub-db`**

4. **Set Environment Variables**
   - **Settings → Environment variables**:
     - `SESSION_SECRET` = any 32+ char random string (`openssl rand -hex 32`)
     - `NEXT_PUBLIC_APP_URL` = your Cloudflare Pages URL (e.g. `https://colombase.pages.dev`)
     - `ADMIN_EMAIL` = your real email (auto-seeded as admin)
     - Optional: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` (default `sandbox`), `RESEND_API_KEY`, `EMAIL_FROM`, `OPENAI_API_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`
     - Payments: PayPal checkout when both `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` are set; otherwise `direct_quote` mode (free quote requests, no real money moves). Mock payments are disabled. Do not set `STRIPE_SECRET_KEY` for payments (Stripe Connect is legacy and not wired to checkout).

5. **Redeploy & Verify**
   - Trigger a deployment (or push to `main`).
   - Open `https://<your-project>.pages.dev/api/health` — on the very first request, D1 automatically creates all 17 tables and seeds Medellín's 10 categories, 16 providers, 3 bundles, and 3 demo accounts!

---

## Google OAuth (PKCE)
1. Google Cloud Console → create an OAuth 2.0 client (Web application).
2. Add authorized redirect URI: `https://<your-pages-url>/api/auth/google/callback`
   (for local dev: `http://localhost:3000/api/auth/google/callback`).
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the Pages project.
   Without both values, the login page's Google button explains what is missing.

## Escrow Auto-Release Cron (daily)
Bookings are auto-released to the provider's payout balance 14 days after
escrow capture (configurable via `platform_settings.auto_release_days`) unless
an admin opens a dispute. Two steps turn this on:

1. **Pages side** — add `CRON_SECRET` (random 32+ char string) in
   Cloudflare Pages → Settings → Environment variables, and set
   `NEXT_PUBLIC_APP_URL` to the Pages URL. The endpoint
   `POST /api/cron/release-escrow` refuses unauthenticated calls (503 when
   the secret is missing, 401 when wrong).
2. **Worker side** — deploy `workers/escrow-cron` (it has its own
   `wrangler.toml` with Cron Trigger `0 2 * * *`):
   ```bash
   cd workers/escrow-cron
   npx wrangler secret put CRON_SECRET   # same value as Pages CRON_SECRET
   npx wrangler deploy
   ```

Verify: `GET https://<pages-url>/api/cron/release-escrow` with the same
`Authorization: Bearer <secret>` header returns the count of due escrows
without releasing anything. Admins can also trigger the sweep from a logged-in
session for local testing.

## Option B: Automated Deploy via GitHub Actions

`.github/workflows/ci.yml` already builds and deploys to Cloudflare Pages on every push to `main` when you add these GitHub Repository Secrets (**Settings → Secrets and variables → Actions**):
- `CLOUDFLARE_API_TOKEN` (Cloudflare API token with *Cloudflare Pages: Edit* and *D1: Edit*)
- `CLOUDFLARE_ACCOUNT_ID` (from Cloudflare Dashboard right sidebar)
- Optional variable `CLOUDFLARE_PAGES_PROJECT` (defaults to `nomadhub-colombia`)
- Optional variable `CLOUDFLARE_D1_DATABASE_NAME` (e.g. `nomadhub-db`) to auto-run `wrangler d1 migrations apply --remote`
