# Path to First Revenue — Decision Checklist

Local-only plan for the first real payment.
This file separates **Aviv-only decisions** from **agent-doable local work**.
It is in dependency order: each block needs the blocks above it.

Full step details are in `docs/LAUNCH_RUNBOOK.md`.
Secret **names** only. Never put values in chat or commits.
Nothing here spends money, deploys, pushes, pays, books, or sends email by itself.

---

## 0. Branch state and integration order (two local fronts)

Two local lines of work start from the same base `247b3f0` (`origin/main`).
Neither line is pushed. Do not merge, push, or deploy until Aviv approves (A10).

| Line | Branch | Commit | Ahead of `247b3f0` | Notes |
| --- | --- | --- | --- | --- |
| Buffy | `feat/escrow-cron-google-oauth-seo` | `250a567` | 11 commits ahead of origin | In this clone. `origin/main` (`605cc97`) merged in. Dry-run notification queue, read-only admin queue panel and tests, `0003`/`0004` migration fix (`bf477b2`), marketing draft bank and launch approval pack. |
| Antigravity | `main` (local copy) | `e283747` | 1 commit | Not in this clone. `/api/bookings` 401 fix, zero-review guards, `migrations/0003_leads.sql`, SEO/canonical/`llms.txt` edits. |

### Integration status (21 Dec 2026)

- A1: closed. Cloudflare Pages project `colombase` exists; `package.json`, CI default, and `docs/DEPLOYMENT.md` now use `colombase`.
- A2: remaining (Aviv). `colombase.co` is not in the Cloudflare zone list. No domain was bought. The site stays on `colombase.pages.dev`.
- A3: closed for now. Live canonical is `https://colombase.pages.dev/en`. Set `NEXT_PUBLIC_APP_URL` to `https://colombase.co` only after A2.
- A4: closed. Live `/api/health` shows `database: cloudflare-d1`. D1 `nomadhub-db` ID matches `wrangler.toml`. Migrations `0001`, `0002` applied.
- A5: partial. Pages secret names present: `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, `ADMIN_EMAIL`, `ADMIN_SETUP_CODE`, `EMAIL_FROM`, `CRON_SECRET`. Missing: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, verification tokens.
- A6: remaining. No Google Cloud access here. Add redirects for `https://colombase.pages.dev/api/auth/google/callback` and `http://localhost:3000/api/auth/google/callback`, then set the Google key names.
- A7: partial. Pages `CRON_SECRET` is set. Worker `colombase-escrow-cron` is not deployed and has no secret yet.
- A8: remaining. Stay `direct_quote` / PayPal sandbox until Aviv gives specific approval.
- A9: remaining. Legal review needs Aviv and a Colombian lawyer.
- A10: partial. Feature branch is 11 commits ahead of origin (`250a567`); Antigravity `e283747` is not on origin or in this clone, so its line cannot be pushed or merged yet. CI `verify` has not run (workflow runs on PR to `main` or push to `main`).
- A11: remaining. PayPal merchant onboarding is Aviv-only.
- A12: remaining. No `RESEND_API_KEY` exists on the Pages project.
- A13: remaining. Provider outreach and commission need Aviv approval.
- A14: remaining. `0003_leads.sql` and `0004_notification_queue.sql` are in the repo and the chain is verified locally, but neither was applied to remote D1.

Status words used below:
- **Done locally** = changed on a branch; not pushed, not deployed.
- **Aviv only** = needs an account, money, legal review, or a call.
- **Deploy-time** = must run or be set during push, CI, deploy, or D1 migration.

Antigravity's blockers are folded into the A table below. No separate list:
- Domain and DNS → A2. `NEXT_PUBLIC_APP_URL` → A3.
- PayPal env names (or stay `direct_quote`) → A5, A8, A11.
- `RESEND_API_KEY` / `EMAIL_FROM` and Resend DNS → A12 (new).
- `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` → A5 optional names.
- Legal terms and privacy approval → A9.
- Provider outreach and commission → A13 (new).
- Approval to apply `0003_leads.sql` and to push/deploy → A10, A14 (new).

Overlap and conflict risk (same files changed on both lines):
- `public/llms.txt`, `src/lib/seo.ts`, `src/app/sitemap.ts`: both lines touch pricing/payment wording, canonical host, and sitemap. Expect text conflicts.
- Canonical host differs: this branch falls back to `https://colombase.co` (`src/lib/seo.ts`); Antigravity smoke shows `colombase.pages.dev`. Pick one host after A2/A3.
- `src/app/api/bookings/route.ts`: this branch changes booking create/list; Antigravity reports the unauthenticated `GET` 401 fix. Check both in one test.
- `src/content/service-faq.ts` and `tests/seo.test.ts`: this branch only. No conflict expected, but re-run `tests/seo.test.ts` after the merge.
- `migrations/0003_leads.sql` and `0004_notification_queue.sql`: both are in the repo now (merged from `origin/main` `605cc97`). `0002` is a no-op because `0001` now creates `providers.website_url` (commit `bf477b2`). Remote D1 still has not received `0003`/`0004` (see A14).
- Provider cards and profile pages (zero-review stars): Antigravity only. Keep this branch's FAQ/price tests green after merge.

Recommended integration order (Aviv approves A10 first):
1. Push Antigravity `main` (`e283747`), or open a PR for it. Let CI `verify` run on Ubuntu.
2. Push this branch `feat/escrow-cron-google-oauth-seo` (`250a567`) and open a PR to `main`.
3. Merge `main` into this branch first. Resolve conflicts in the shared SEO, `llms.txt`, and bookings files. Pick one canonical host (A2/A3) and one price/payment wording.
4. Re-run `npm run typecheck`, `npm run lint`, `npm test`. Confirm `tests/seo.test.ts` passes and unauthenticated `GET /api/bookings` returns 401.
5. Merge this branch to `main` (one history). Deploy once after A1–A9. Apply `0003_leads.sql` after Aviv approval (A14).

---

## A. Aviv-only decisions (need an account, money, legal review, or a call)

| # | Decision | Recommended default | Why this default |
| --- | --- | --- | --- |
| A1 | Cloudflare Pages project name | `colombase` | Closed 21 Dec 2026. Matches the brand, `docs/DEPLOY.md`, and the existing Pages project `colombase`. `package.json` (`pages:deploy`) and `.github/workflows/ci.yml` now use it. |
| A2 | Domain and DNS | Use `colombase.co` with `www.colombase.co` in the same Cloudflare account as the Pages project. | DNS is simplest when the zone and Pages live in one account. Canonicals and sitemap already fall back to `https://colombase.co`. |
| A3 | `NEXT_PUBLIC_APP_URL` | `https://colombase.pages.dev` for now; `https://colombase.co` after A2 (set for build **and** runtime). | All canonical URLs, `hreflang`, OG tags, sitemap, robots, and JSON-LD are generated at build time from this value. Set it before the build, not after. Live canonical is `https://colombase.pages.dev/en`. |
| A4 | D1 binding | Pages binding variable `DB` → database `nomadhub-db` (same database as `wrangler.toml`). | The code already reads `env.DB`. The name `nomadhub-db` is internal; renaming the DB is not needed for launch. |
| A5 | Production secret names | `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, `ADMIN_EMAIL`, `ADMIN_SETUP_CODE`, `CRON_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` (`sandbox` first), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Optional later: `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`. | `SESSION_SECRET` is required or production requests fail. Do **not** set `ALLOW_DEMO_AUTH_LINKS=true`. The admin claim flow needs an admin profile for `ADMIN_EMAIL`: set `ALLOW_ADMIN_BOOTSTRAP=true` for one `/api/health` request, then remove it after the one-time claim. |
| A6 | Google OAuth redirect | Redirect URI `https://colombase.co/api/auth/google/callback`; JS origin `https://colombase.co`. Add the `pages.dev` callback only if needed for previews. Local host stays `http://localhost:3000`. | Matches the callback route in code. Without this, Google login fails in production. |
| A7 | Cron worker parity | Set `CRON_PAGES_URL=https://colombase.co` and the same `CRON_SECRET` value in the Pages project and `workers/escrow-cron`. | With a different secret, the daily auto-release worker gets 401 (or 503 when Pages has no `CRON_SECRET`), and held escrow never auto-releases. |
| A8 | Payment provider | **PayPal first** (sandbox, then live). Keep Stripe Connect and Wompi/PayU as later additions. | PayPal is the only live-ready flow in current code (`PAYPAL_*` env vars and `/api/payments/paypal`). It supports USD pricing, which matches the site. Stripe Connect is legacy and not wired to checkout. Wompi/PayU are not implemented and would need a new adapter plus COP pricing decisions. Start with the lowest-code path to real money. |
| A9 | Legal review | Colombian lawyer reviews Terms, Privacy, Cancellation, Accessibility, escrow rules, Ley 1581 data handling, and provider verification wording before live payments. | Legal review is a hard gate for real payments and consumer protection. Keep "Draft" labels until approved. |
| A10 | Push branch and run Linux/CI `pages:build` | Aviv approves push of `feat/escrow-cron-google-oauth-seo` (`250a567`, 11 ahead), opens PR to `main`, and lets the `verify` job run on Ubuntu. | Windows cannot create the symlinks that `next-on-pages` needs without Developer Mode/admin. CI on Ubuntu is the real build proof. |
| A11 | PayPal merchant onboarding | Business PayPal account, merchant verification, bank payout setup, REST app keys (`sandbox` first). | Only Aviv can complete merchant checks and see live keys. |
| A12 | Email delivery (Resend), or stay in-app | Optional for first revenue: set `RESEND_API_KEY` and `EMAIL_FROM`, and add the Resend DNS records for the sending domain. | Without Resend, booking links show in-app only. No real email is needed to take a first payment. |
| A13 | Provider outreach and commission | Confirm the 12% platform fee and which providers Aviv will contact first. Outreach comes from Aviv's own account. | No code sends outreach. Providers must be live and reachable before a customer can pay. |
| A14 | Approve and apply `migrations/0003_leads.sql` and `0004_notification_queue.sql` | Review the files now in the repo, then apply them to remote D1. `0003` zeroes rating rows for providers with no reviews. `0004` creates the dry-run queue only; it adds no rows and sends nothing. | Both files are in the repo. The chain was checked locally on a fresh D1, an already-applied `0001`/`0002` DB, and a DB with no `d1_migrations` history. Deploy-time step; needs Aviv approval. |

### Recommended order for Aviv decisions

A1 → A2 → A3 → A10 (integrate both lines, CI green on Linux) → A4 → A5 → A6 → A7 → A11 → A8 sandbox test → A9 legal sign-off → A14 apply `0003_leads.sql` → deploy → A8 live switch.

A9 legal review, A12 email setup, and A13 outreach can run in parallel with A11 and the sandbox test.
A9 must finish before the live switch. A13 should start before the sandbox test.

---

## B. Agent-doable local work (no accounts, no spend, no live calls)

Done in this branch already:

| # | Work | Status |
| --- | --- | --- |
| B1 | Bundle checkout UI tests (`e2e/bundle-checkout.spec.ts`) | Done — covers direct_quote (pay button hidden, pay_escrow 400) and escrow mode (gated on `E2E_PAYPAL_CONFIGURED=true`) |
| B2 | Guest journey E2E (`e2e/guest-journey.spec.ts`) | Done — covers direct_quote (pay button hidden, pay_escrow 400) and escrow mode (gated on `E2E_PAYPAL_CONFIGURED=true`) |
| B3 | Curated localized FAQs for all 10 categories plus bundles, with visible section + `FAQPage` JSON-LD | Done — covered in `tests/seo.test.ts`; prices checked against seed data |
| B4 | Sitemap cleanup, OG alternate locales, legal/cancel metadata, `llms.txt` absolute URLs | Done |
| B5 | Booking message network error handling | Done |
| B6 | Release checklist doc (this file) | Done |

Done locally on Antigravity `main` (`e283747`, not in this clone, not pushed):
- `GET /api/bookings` returns 401 without login (was 500 on the live site).
- `robots.txt`, `sitemap.xml`, `llms.txt`, and canonical URLs show `colombase.pages.dev` in local smoke; `llms.txt` has `direct_quote` and PayPal-ready wording.
- Zero-review guards: 20 providers have `ratingAvg` 0; cards and profiles hide stars when `review_count` is 0.
- `migrations/0003_leads.sql` zeroes rating rows for unreviewed providers. Not applied to remote D1 (see A14).

Still agent-doable locally, in dependency order, if Aviv wants more work before launch:

| # | Local task | Notes |
| --- | --- | --- |
| B7 | Align repo project name to Aviv's A1 choice | Edit `package.json`, `.github/workflows/ci.yml`, `docs/DEPLOY.md`, `docs/LAUNCH_RUNBOOK.md` in one commit. |
| B8 | Add a PayPal sandbox checklist script or doc with exact env NAMES | No keys, no live calls. Only useful after A11. |
| B9 | Editorial guides hub for long-tail SEO/AEO | High value but not required for first revenue. See `docs/SEO.md` known gaps. |
| B10 | Wompi/PayU adapter design doc (no code) | Only if Aviv picks a COP provider later. |
| B11 | Switch sitemap to a D1-backed route before provider count grows past seed data | Not needed for launch with seed providers. |

---

## C. First-revenue gate (all must be true)

1. A1–A7 set and verified with read-only checks (`/api/health`, canonical in HTML, `robots.txt`, `sitemap.xml`).
2. A10 CI `verify` green on Linux.
3. A11 PayPal sandbox payment succeeds end to end and escrow shows `held`.
4. A9 legal pages approved.
5. A8 `PAYPAL_ENV=live` only after steps 1–4.
6. Both local lines are merged into one `main`, and CI `verify` is green after the merge.
7. A13 providers are contacted and confirmed reachable.
