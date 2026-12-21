# Deployment — ColomBase on Cloudflare Pages

## Current state (live)

| Item | Value |
| --- | --- |
| Production URL | https://colombase.pages.dev |
| Cloudflare Pages project | `colombase` (account `avivashke95@gmail.com`) |
| D1 database | `nomadhub-db` — `74fdc896-3b62-450c-a7ff-400504921025`, binding `DB` |
| Schema | `migrations/0001_init.sql`, already applied to the remote DB |
| Data | 16 providers, 10 categories, 3 bundles (seeded on first request) |
| Runtime env (`pages secret`) | `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, `ADMIN_EMAIL`, `ADMIN_SETUP_CODE`, `EMAIL_FROM` |
| Payments | PayPal checkout when `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` are set; otherwise `direct_quote` mode (free quote requests, no real money moves). See "Payments" below. |
| Not configured yet (check with `wrangler pages secret list`) | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV`, `CRON_SECRET`, `RESEND_API_KEY` (verification links show in-app), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `WHATSAPP_*`, `OPENAI_API_KEY`, `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` |

Seeded logins and the admin claim code are in `SEED_ACCOUNTS.md` (git-ignored).

## Redeploy

`NEXT_PUBLIC_APP_URL` **must** be set on the build as well as at runtime: `sitemap.xml`, `robots.txt`
and the static shell are generated during the build.

```bash
NEXT_PUBLIC_APP_URL=https://colombase.pages.dev npm run pages:build
npx wrangler pages deploy .vercel/output/static --project-name=colombase --branch main --commit-dirty=true
```

Verify afterwards:

```bash
curl -s https://colombase.pages.dev/api/health
curl -s https://colombase.pages.dev/en | grep -o 'rel="canonical" href="[^"]*"'
curl -s https://colombase.pages.dev/robots.txt | grep -i sitemap
```

## Attaching a custom domain (the one step that needs a human)

1. Own the domain and add it as a zone in the same Cloudflare account (or use a subdomain of a zone
   already there).
2. Pages project → **Custom domains** → add `colombase.co` (and `www`). Cloudflare creates the DNS
   record automatically when the zone is on the account; otherwise add the shown CNAME at your DNS host.
3. Rebuild and redeploy with the new origin — canonicals, hreflang, `og:image`, JSON-LD `@id`,
   sitemap and robots all derive from `NEXT_PUBLIC_APP_URL`:

```bash
NEXT_PUBLIC_APP_URL=https://colombase.co npm run pages:build
npx wrangler pages deploy .vercel/output/static --project-name=colombase --branch main --commit-dirty=true
npx wrangler pages secret put NEXT_PUBLIC_APP_URL --project-name colombase   # paste https://colombase.co
```

`colombase.co` had no DNS records when this was written, so the site currently canonicalises to
`https://colombase.pages.dev`.

## D1 maintenance

```bash
npx wrangler d1 execute nomadhub-db --remote --command "select count(*) from providers"
npm run db:migrate:remote          # apply new migrations
```

## Payments

- Mock payments are disabled in production. `isMockPaymentsMode()` always returns `false`.
- `GET /api/health` shows `paymentsMode`:
  - `paypal` when both `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` are set. Checkout uses PayPal Orders v2 at `/api/payments/paypal`.
  - `direct_quote` when either key is missing. Quote requests are free; the provider sends a fixed USD quote in the booking thread.
- `PAYPAL_ENV` defaults to `sandbox`. Only `live` or `production` uses the live PayPal API.
- Stripe Connect is legacy and not wired to checkout. Do not set `STRIPE_SECRET_KEY` for payments.
- `getPaymentProvider()` returns an internal tracking stub only. It records escrow states and moves no money.
- Secret **names** only. For the full list and steps, see `docs/LAUNCH_RUNBOOK.md` and `docs/REVENUE_CHECKLIST.md` (A5, A8, A11).

## Environment variables

Copy `.env.example` → `.dev.vars` for local development, or set them as Pages secrets:

```bash
printf '%s\n' "<value>" | npx wrangler pages secret put <NAME> --project-name colombase
```
