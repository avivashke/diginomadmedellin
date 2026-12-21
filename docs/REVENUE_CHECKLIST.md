# Path to First Revenue — Decision Checklist

Local-only plan for the first real payment.
This file separates **Aviv-only decisions** from **agent-doable local work**.
It is in dependency order: each block needs the blocks above it.

Full step details are in `docs/LAUNCH_RUNBOOK.md`.
Secret **names** only. Never put values in chat or commits.
Nothing here spends money, deploys, pushes, pays, books, or sends email by itself.

---

## A. Aviv-only decisions (need an account, money, legal review, or a call)

| # | Decision | Recommended default | Why this default |
| --- | --- | --- | --- |
| A1 | Cloudflare Pages project name | `colombase` | Matches the brand, the domain `colombase.co`, and `docs/DEPLOY.md`. Update `package.json` (`pages:deploy`) and `.github/workflows/ci.yml` to use it. Today they say `nomadhub-colombia`; pick one name and use it everywhere. |
| A2 | Domain and DNS | Use `colombase.co` with `www.colombase.co` in the same Cloudflare account as the Pages project. | DNS is simplest when the zone and Pages live in one account. Canonicals and sitemap already fall back to `https://colombase.co`. |
| A3 | `NEXT_PUBLIC_APP_URL` | `https://colombase.co` (set for build **and** runtime). | All canonical URLs, `hreflang`, OG tags, sitemap, robots, and JSON-LD are generated at build time from this value. Set it before the build, not after. |
| A4 | D1 binding | Pages binding variable `DB` → database `nomadhub-db` (same database as `wrangler.toml`). | The code already reads `env.DB`. The name `nomadhub-db` is internal; renaming the DB is not needed for launch. |
| A5 | Production secret names | `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, `ADMIN_EMAIL`, `ADMIN_SETUP_CODE`, `CRON_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` (`sandbox` first), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Optional later: `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`. | `SESSION_SECRET` is required or production requests fail. Do **not** set `ALLOW_DEMO_AUTH_LINKS=true`. The admin claim flow needs an admin profile for `ADMIN_EMAIL`: set `ALLOW_ADMIN_BOOTSTRAP=true` for one `/api/health` request, then remove it after the one-time claim. |
| A6 | Google OAuth redirect | Redirect URI `https://colombase.co/api/auth/google/callback`; JS origin `https://colombase.co`. Add the `pages.dev` callback only if needed for previews. Local host stays `http://localhost:3000`. | Matches the callback route in code. Without this, Google login fails in production. |
| A7 | Cron worker parity | Set `CRON_PAGES_URL=https://colombase.co` and the same `CRON_SECRET` value in the Pages project and `workers/escrow-cron`. | With a different secret, the daily auto-release worker gets 401 (or 503 when Pages has no `CRON_SECRET`), and held escrow never auto-releases. |
| A8 | Payment provider | **PayPal first** (sandbox, then live). Keep Stripe Connect and Wompi/PayU as later additions. | PayPal is the only live-ready flow in current code (`PAYPAL_*` env vars and `/api/payments/paypal`). It supports USD pricing, which matches the site. Stripe Connect is legacy and not wired to checkout. Wompi/PayU are not implemented and would need a new adapter plus COP pricing decisions. Start with the lowest-code path to real money. |
| A9 | Legal review | Colombian lawyer reviews Terms, Privacy, Cancellation, Accessibility, escrow rules, Ley 1581 data handling, and provider verification wording before live payments. | Legal review is a hard gate for real payments and consumer protection. Keep "Draft" labels until approved. |
| A10 | Push branch and run Linux/CI `pages:build` | Aviv approves push of `feat/escrow-cron-google-oauth-seo`, opens PR to `main`, and lets the `verify` job run on Ubuntu. | Windows cannot create the symlinks that `next-on-pages` needs without Developer Mode/admin. CI on Ubuntu is the real build proof. |
| A11 | PayPal merchant onboarding | Business PayPal account, merchant verification, bank payout setup, REST app keys (`sandbox` first). | Only Aviv can complete merchant checks and see live keys. |

### Recommended order for Aviv decisions

A1 → A2 → A3 → A10 (CI green on Linux) → A4 → A5 → A6 → A7 → A11 → A8 sandbox test → A9 legal sign-off → A8 live switch.

A9 legal review can run in parallel with A11 and the sandbox test, but it must finish before the live switch.

---

## B. Agent-doable local work (no accounts, no spend, no live calls)

Done in this branch already:

| # | Work | Status |
| --- | --- | --- |
| B1 | Mocked bundle checkout UI tests (`e2e/bundle-checkout.spec.ts`) | Done — 5/5 pass locally |
| B2 | Guest journey E2E (`e2e/guest-journey.spec.ts`) | Done — 4/4 pass locally |
| B3 | Curated localized FAQs for all 10 categories plus bundles, with visible section + `FAQPage` JSON-LD | Done — covered in `tests/seo.test.ts`; prices checked against seed data |
| B4 | Sitemap cleanup, OG alternate locales, legal/cancel metadata, `llms.txt` absolute URLs | Done |
| B5 | Booking message network error handling | Done |
| B6 | Release checklist doc (this file) | Done |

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
