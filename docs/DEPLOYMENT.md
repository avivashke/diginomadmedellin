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
     - `NEXT_PUBLIC_APP_URL` = your Cloudflare Pages URL (e.g. `https://nomadhub-colombia.pages.dev`)
     - `ADMIN_EMAIL` = your real email (auto-seeded as admin)
     - Optional: `STRIPE_SECRET_KEY`, `RESEND_API_KEY`, `OPENAI_API_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`

5. **Redeploy & Verify**
   - Trigger a deployment (or push to `main`).
   - Open `https://<your-project>.pages.dev/api/health` — on the very first request, D1 automatically creates all 17 tables and seeds Medellín's 10 categories, 16 providers, 3 bundles, and 3 demo accounts!

---

## Option B: Automated Deploy via GitHub Actions

`.github/workflows/ci.yml` already builds and deploys to Cloudflare Pages on every push to `main` when you add these GitHub Repository Secrets (**Settings → Secrets and variables → Actions**):
- `CLOUDFLARE_API_TOKEN` (Cloudflare API token with *Cloudflare Pages: Edit* and *D1: Edit*)
- `CLOUDFLARE_ACCOUNT_ID` (from Cloudflare Dashboard right sidebar)
- Optional variable `CLOUDFLARE_PAGES_PROJECT` (defaults to `nomadhub-colombia`)
- Optional variable `CLOUDFLARE_D1_DATABASE_NAME` (e.g. `nomadhub-db`) to auto-run `wrangler d1 migrations apply --remote`
