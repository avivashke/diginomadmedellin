# Next 3 Revenue Blockers — Aviv Actions

Date: 22 December 2026. Names only. No secret values are in this file.
No deploy, push, merge, account creation or send was done.

## Live SEO spot-check (read-only, 22 Dec)

- `GET /robots.txt`: 200. Blocks `/api/`, admin, dashboard, provider, settings, bookings, auth.
- `GET /sitemap.xml`: 200, 126 URLs.
- `GET /api/health`: `ok: true`, `database: cloudflare-d1`, `paymentsMode: direct_quote`.
- Canonical tags match the page path on `/en`, `/en/bundles`, `/en/cities/medellin` (all 200).
- No local SEO defect found. No code change made.

## Blocker 1 — Local commits are not deployed

The live site still runs the older `main` (`1435ea0`). The SEO fixes, the dry-run
queue and the admin queue panel are local only.

Aviv actions, in this order:

1. Approve the push of branch `feat/fix-e2e-failures`. It contains this chain,
   oldest first: `b6ebdb2` -> `ad778d1` -> `c2584a5` -> `12811be` -> `dab139e`.
   The commits are already stacked in one branch, so one push carries all five.
2. Open PRs to `main` and merge in that same order if the branch is split:
   `b6ebdb2` -> `ad778d1` -> `c2584a5` -> `12811be` -> `dab139e`.
3. CI `.github/workflows/ci.yml` auto-deploys on push to `main`. No deploy
   command is needed.
4. After deploy, check `GET https://colombase.pages.dev/api/health` shows
   `ok: true` and `database: cloudflare-d1`.
5. Confirm remote D1 migrations `0003` and `0004` are applied (read-only query:
   `SELECT name FROM d1_migrations ORDER BY id`).

## Blocker 2 — No real payment path (PayPal sandbox keys)

The site stays in `direct_quote` mode. No customer can pay on the site.

Env names only:

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV` (`sandbox` first, `live` only in a separate approved step)
- `E2E_PAYPAL_CONFIGURED` (`true` locally to run the 5 skipped escrow e2e tests)

Aviv actions:

1. Create a PayPal sandbox REST app in the PayPal Developer Dashboard.
2. Set the three `PAYPAL_*` names on the local dev server first. Do not commit values.
3. Run `E2E_BASE_URL=http://localhost:3000 E2E_PAYPAL_CONFIGURED=true npx playwright test --workers=1`
   to cover the 5 skipped escrow tests.
4. Do one manual sandbox checkout with a sandbox buyer account. Check capture,
   booking state and the `payments` row. Check cancel and failure paths.
5. Only after that passes: set the same names on Pages, then switch to `live`
   in a separate approved step.

Full steps: `docs/ENV_SANDBOX_CHECKLIST.md`.

## Blocker 3 — No email delivery (Resend keys)

Signup and password-reset links show in-app only. No real email goes out.
The notification queue stays `status = dry_run` (77 rows locally).

Env names only:

- `RESEND_API_KEY`
- `EMAIL_FROM`

Aviv actions:

1. Create a Resend account and add the sending domain DNS records.
2. Set `RESEND_API_KEY` and `EMAIL_FROM` on Pages.
3. Do not expect queue emails. Real queue sending is not built. It needs a
   separate build and approval before any row moves to `queued` or `sent`.

## Not in this list

- No spending, credit purchase, domain purchase or account creation by Buffy.
- No sends. Queue stays `dry_run` with 0 sent.
