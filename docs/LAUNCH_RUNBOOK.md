# ColomBase Launch Runbook (ordered)

One ordered path from the current branch to a live, paid-ready site.
Do the steps in this order. Each step says who must do it.

Legend:
- **Aviv only** = needs an account, payment, legal review, or a decision.
- **Verify after** = Buffy can check it from the repo or with read-only commands once Aviv does the step.
- Secret **names** only. Never paste secret values in chat or commits.

Current branch: `feat/escrow-cron-google-oauth-seo` (`250a567`), 11 commits ahead of origin, 0 behind.
`origin/main` is at `605cc97` (PR13) and is merged into this branch.
`migrations/0003_leads.sql` and `0004_notification_queue.sql` are in the repo;
`0002` is a no-op and `0001` creates `providers.website_url` (commit `bf477b2`).
Second local line: Antigravity `main` (`e283747`) is not in this clone and not on origin. Merge is blocked until it is available.
See `docs/REVENUE_CHECKLIST.md` section 0 for the branch state, overlap risks, and integration order.

---

## 0. Pre-flight (Aviv only, then Buffy verifies)

1. Aviv approves a push of both local lines: first Antigravity `main` (`e283747`), then `feat/escrow-cron-google-oauth-seo` (`596338d`).
2. Merge `main` into the feature branch, resolve conflicts in the shared SEO, `llms.txt`, and bookings files, and pick one canonical host. Then open a PR to `main` or fast-forward `main`.
3. CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests, and `npm run pages:build` on Ubuntu. It must pass before deploy.
4. Cloudflare Pages project name is `colombase` (A1 closed). `docs/DEPLOY.md`, `package.json` (`pages:deploy`), and `.github/workflows/ci.yml` all use `colombase` now.
5. Confirm the GitHub repo secrets and variables that CI deploy reads:
   - Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
   - Variables: `CLOUDFLARE_PAGES_PROJECT`, `CLOUDFLARE_D1_DATABASE_NAME`.
   - Without the two secrets, CI skips deploy (verify job still runs).

**Verify after:** CI run is green on `main`; `git log -1` on `main` shows the merge.

---

## 1. Domain and DNS (Aviv only)

1. Own the domain (planned: `colombase.co`, plus `www`).
2. Add the domain as a zone in the same Cloudflare account that holds the Pages project.
   If DNS stays at another registrar, keep the zone there and add the CNAME that Pages shows.
3. Wait until the domain is Active in Cloudflare DNS.

**Do not add the custom domain in Pages yet.** Step 2 and 3 must be ready first, because
canonical URLs, `hreflang`, `og:image`, JSON-LD, `sitemap.xml`, and `robots.txt` are generated at
build time from `NEXT_PUBLIC_APP_URL`.

---

## 2. Pages project, D1 binding, and build settings (Aviv only)

1. Cloudflare Dashboard → **Workers & Pages** → the ColomBase Pages project → **Settings → Functions**:
   - Compatibility flags (Production and Preview): `nodejs_compat`.
   - Compatibility date: `2025-01-01`.
   - D1 database binding: variable name **`DB`** → database **`nomadhub-db`** (ID in `wrangler.toml`).
2. **Settings → Builds & deployments**:
   - Build command: `npm run pages:build`
   - Build output directory: `.vercel/output/static`
   - Environment variable for the build: `NODE_VERSION` = `22`
   - Build environment variable: `NEXT_PUBLIC_APP_URL` = the final origin (for example `https://colombase.co`).
     Set it for the build, not only at runtime.
3. Local Linux/CI build command (same result as the old script):
   ```bash
   npm ci
   NEXT_PUBLIC_APP_URL=https://colombase.co npm run pages:build
   ```
   `npm run pages:build` now runs `node scripts/pages-build.mjs`. It runs `vercel build` through the
   shell, then `next-on-pages --skip-build`. This is the same two steps that
   `npx @cloudflare/next-on-pages@1` does on Linux, so deploy behaviour does not change.
   Windows notes:
   - The old `npx @cloudflare/next-on-pages@1` script failed on Windows with `spawn npx ENOENT`
     (next-on-pages spawns `npx` without a shell, and Windows needs `npx.cmd`).
   - The new script fixes that step. On Windows it then stops at
     `EPERM ... symlink` in next-on-pages output dedupe, because creating symlinks needs Developer
     Mode or admin rights. On Linux/CI this step works.
   - So treat Linux/CI (GitHub Actions `verify` job) as the build proof. On a Windows machine without
     symlink rights, use the diagnostic command
     `npx next-on-pages --skip-build --disableChunksDedup` only to inspect the output; do not deploy
     that output.
4. Apply D1 migrations (remote), only after the binding exists and Aviv approves (A14).
   First run the read-only preflight:
   ```bash
   npx wrangler d1 execute nomadhub-db --remote --command "SELECT name FROM d1_migrations ORDER BY id"
   npx wrangler d1 execute nomadhub-db --remote --command "PRAGMA table_info(providers)"
   ```
   Expected remote state before this step: `0001_init.sql` and `0002_real_providers_and_paypal.sql` are
   recorded in `d1_migrations` (or the DB was created only by app bootstrap and has no
   `d1_migrations` table yet). Both cases now work with:
   ```bash
   npx wrangler d1 migrations apply nomadhub-db --remote
   ```
   The chain was checked locally on a fresh D1 and on a bootstrapped D1 with no `d1_migrations`
   history. `0002` is a no-op because `0001` now creates `providers.website_url`; this stops the
   old `duplicate column name: website_url` error from blocking `0003` and `0004`.
   What this changes on remote D1:
   - `0003_leads.sql`: creates table `lead_inquiries` and index `idx_lead_inquiries_status`;
     sets `rating_avg = 0, review_count = 0` for providers with no rows in `reviews`.
   - `0004_notification_queue.sql`: creates table `notification_queue` and indexes
     `idx_notification_queue_status`, `idx_notification_queue_booking`. It adds no rows and sends
     nothing; queue rows stay `status = 'dry_run'`.
   - Writes 4 rows to `d1_migrations` (or checks off the pending `0003`/`0004` rows).
   Optional backup before apply:
   ```bash
   npx wrangler d1 export nomadhub-db --remote --output=nomadhub-db-backup-$(date +%F).sql
   ```
   After apply, verify (read-only):
   ```bash
   npx wrangler d1 execute nomadhub-db --remote --command "SELECT name FROM d1_migrations ORDER BY id"
   npx wrangler d1 execute nomadhub-db --remote --command "SELECT COUNT(*) AS n FROM lead_inquiries"
   npx wrangler d1 execute nomadhub-db --remote --command "SELECT status, COUNT(*) AS n FROM notification_queue GROUP BY status"
   ```

   **Fresh-eyes verdict on the `0001`/`0002` edit (21 Dec 2026, commit `bf477b2`):**
   Safe. Wrangler `d1_migrations` stores migration names only, not file checksums, so
   databases that already ran the old `0001`/`0002` do not re-run them and are not
   affected. Local checks on throwaway D1 databases:
   - A DB with the old `0001` plus the old `0002` `ALTER TABLE` already applied and only
     `0001`/`0002` recorded: `migrations apply` runs only `0003`/`0004` and exits 0.
   - A DB where all tables already exist but `d1_migrations` was missing (the old failure
     case): `migrations apply` runs all four and exits 0. Before the fix it failed at
     `0002` with `duplicate column name: website_url`.
   - Fresh DB: all four apply and exit 0. Re-running the `0003` and `0004` SQL files
     also exits 0.
   - Schema compare (`sqlite_master`, tables plus indexes): fresh, old-`0001`/`0002`
     path, and no-history path are identical.
   One known difference stays from before this fix: the app bootstrap in
   `src/lib/db/client.ts` creates the same tables and columns but not the 0001
   indexes. Running `migrations apply` afterward adds any missing indexes because they
   use `CREATE INDEX IF NOT EXISTS`.

**Verify after:** `GET https://<pages-url>/api/health` returns `{"ok":true,"database":"cloudflare-d1",...}`.

---

## 3. Pages custom domain (Aviv only)

1. Pages project → **Custom domains** → add `colombase.co` and `www.colombase.co`.
2. Let Cloudflare create the DNS records (zone is on the account in step 1).
3. Re-run the build with `NEXT_PUBLIC_APP_URL=https://colombase.co` and deploy again, so the
   canonical URLs and sitemap use the custom domain.

**Verify after:** `curl -s https://colombase.co/en | grep canonical` shows `https://colombase.co/en`.

---

## 4. Secret NAMES to set (Aviv only; values stay out of chat and commits)

Set these in **Pages → Settings → Environment variables** (Production; add Preview if wanted),
with `npx wrangler pages secret put <NAME> --project-name <project>` or the dashboard.

Required for a safe production launch:
- `SESSION_SECRET` — random 32+ chars. The app refuses production requests without it.
- `NEXT_PUBLIC_APP_URL` — final origin (build and runtime).
- `ADMIN_EMAIL` — owner admin email.
- `ADMIN_SETUP_CODE` — one-time admin claim code.
  The claim flow needs an admin profile with this email (`password_hash = 'UNCLAIMED'`).
  The code creates it only when `ALLOW_ADMIN_BOOTSTRAP=true` is set and `/api/health` is requested.
  Set `ALLOW_ADMIN_BOOTSTRAP=true` for one request, then remove it after the one-time claim.
  Without it, the claim flow returns 404 "Admin profile not found".
- `CRON_SECRET` — random 32+ chars; must match the worker secret in step 6.

Payments and login:
- `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` (`sandbox` first, then `live`).
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

Email and notifications (optional at first; without them links show in-app only):
- `RESEND_API_KEY`, `EMAIL_FROM`, plus the Resend DNS records for the sending domain (A12).

Optional / later:
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (not wired to a live flow in current code).
- `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`
  (webhook POST answers 503 without `WHATSAPP_APP_SECRET`; it verifies `X-Hub-Signature-256`).
- `OPENAI_API_KEY`, `OPENAI_MODEL`.
- `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`.

Do not set `ALLOW_DEMO_AUTH_LINKS=true` in production.

**Verify after:** Buffy can confirm only which names exist (`wrangler pages secret list`), never values.

---

## 5. Google OAuth redirect (Aviv only)

1. Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web application).
2. Authorized redirect URIs:
   - `https://colombase.co/api/auth/google/callback`
   - `https://<pages-url>/api/auth/google/callback` (optional, for the pages.dev host)
   - `http://localhost:3000/api/auth/google/callback` (local only)
3. Authorized JavaScript origins: `https://colombase.co` and `http://localhost:3000`.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (step 4).

**Verify after:** `GET https://colombase.co/api/auth/google?format=json&locale=en` returns a Google URL
(no token exchange happens yet). Buffy can also check that the callback clears the state cookie.

---

## 6. Escrow cron Worker (Aviv only)

1. In `workers/escrow-cron/wrangler.toml`, set `CRON_PAGES_URL` to the final origin (for example
   `https://colombase.co`) and confirm the schedule `0 2 * * *` (02:00 UTC daily).
2. Deploy the worker:
   ```bash
   cd workers/escrow-cron
   npx wrangler secret put CRON_SECRET   # same value as Pages CRON_SECRET
   npx wrangler deploy
   ```
3. Confirm the Pages project has the matching `CRON_SECRET`.

**Verify after:** a `GET` to `/api/cron/release-escrow` with `Authorization: Bearer <CRON_SECRET>`
returns the count without releasing anything; a `POST` releases only due escrows.

---

## 7. Payment provider onboarding (Aviv only)

1. Create the business PayPal account and complete merchant verification and bank payout setup.
2. Create PayPal REST app credentials (sandbox first, then live). Set `PAYPAL_CLIENT_ID`,
   `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV`.
3. Test in PayPal sandbox with a sandbox buyer account: book, approve, return to `/api/payments/paypal`,
   confirm the booking shows `Escrow: held`, then cancel/dispute and confirm refund/status.
4. Only then switch `PAYPAL_ENV` to `live`.
5. Wompi and PayU are not implemented in the current code. The mock/direct tracker is used when PayPal
   is not configured; no real money moves. Stripe Connect is legacy and not wired to checkout.

**Verify after:** Buffy can run read-only health checks and unit tests; only Aviv can see live PayPal
credentials and merchant status.

---

## 8. Legal review (Aviv only, with a Colombian lawyer)

1. Review the draft pages: Terms (`/en/legal/terms`), Privacy (`/en/legal/privacy`),
   Cancellation (`/en/legal/cancel`), Accessibility (`/en/legal/accessibility`).
2. Confirm consumer-protection wording, escrow/cancellation rules, data processing (Ley 1581),
   tax/invoicing for platform commission, and provider verification claims.
3. Replace draft labels and remove "Draft" from titles where approved.

**Verify after:** Buffy can confirm the pages render with the approved text after Aviv commits it.

---

## 9. Smoke tests after deploy (Aviv runs or approves; Buffy verifies read-only where possible)

Run in this order on the live domain:

1. `GET https://colombase.co/api/health` → `ok: true`, `paymentsMode` is `paypal` when keys are set.
   `GET /api/bookings` without login returns 401. Provider cards and profiles with `review_count` 0 hide stars.
2. `GET https://colombase.co/robots.txt` and `sitemap.xml` show the custom domain.
3. Open `/en`, `/he` (RTL), `/es`, `/en/providers`, one provider profile, `/en/bundles`.
4. Sign up a test customer with a real email; verify the email arrives (or in-app link), then log in.
5. Create a quote request; provider sends a quote; customer pays with PayPal sandbox; booking shows
   `confirmed` and `Escrow: held`.
6. Cancel a held booking and confirm the refund path; open a dispute on another held booking.
7. Confirm completion and confirm the booking shows `completed` / `Escrow: released`.
8. Admin login and admin claim flow work; `/en/admin` rejects non-admin users.
9. Google login returns to the right page; the state cookie is cleared after callback.
10. Cron: run the worker manually or wait one day; check `audit_log` for auto-releases.

## 10. Local verification commands (repeat anytime)

```bash
npm run typecheck
npm run lint
npm test                       # unit tests with mocked D1 and payment provider

# UI click-through (needs a local dev server on port 3000; no remote data)
# 1. direct_quote mode (default: no PayPal keys on the dev server)
npm run dev -- --hostname 127.0.0.1 --port 3000
E2E_BASE_URL=http://localhost:3000 npx playwright test --workers=1

# 2. escrow mode (needs WORKING PayPal sandbox keys on the dev server)
PAYPAL_CLIENT_ID=<sandbox-id> PAYPAL_CLIENT_SECRET=<sandbox-secret> PAYPAL_ENV=sandbox npm run dev -- --hostname 127.0.0.1 --port 3000
E2E_BASE_URL=http://localhost:3000 E2E_PAYPAL_CONFIGURED=true npx playwright test --workers=1
```

Notes for local runs:
- Use `http://localhost:3000`, not `127.0.0.1:3000`. `next dev` treats the request origin as
  `localhost`, so same-origin API calls from `127.0.0.1` get `403 Cross-origin request refused`.
- The specs have two payment modes (see `e2e/payments-mode.ts`). Without `E2E_PAYPAL_CONFIGURED`,
  the specs check direct_quote: the pay button is hidden, the direct quote note is shown, and
  `PATCH pay_escrow` returns 400. With `E2E_PAYPAL_CONFIGURED=true`, the escrow tests run.
- The escrow tests need working PayPal sandbox keys. When keys are set, creating a fixed-price
  booking calls PayPal Orders v2. Dummy keys make that call fail with 500, so booking creation
  fails. Without keys, `PATCH pay_escrow` returns 400 and the pay button is hidden.
- `E2E_CHROMIUM_PATH` can point to an already-installed Chromium executable if the Playwright
  revision is not downloaded.
- The UI test creates throwaway `e2e_*@nomadhub.test` customers in the local D1 file and makes no
  real payments, bookings, or emails.

Nothing in this runbook has been deployed, paid, booked, or emailed by Buffy.
