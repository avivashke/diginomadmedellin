# Launch Approval Pack — Aviv Decisions in Order

Date: 21 Dec 2026. One page. Five decisions, in the order needed.
Secret **names** only. No secret values are in this file.
Nothing here has been pushed, deployed, migrated or sent.
Details for each step are in `docs/LAUNCH_RUNBOOK.md`.

---

## 1. Push the branch and open a PR

- **Branch:** `feat/escrow-cron-google-oauth-seo`
- **State:** 10 commits ahead of its origin branch, 0 behind. `origin/main`
  (`605cc97`, PR13 incl. `0003_leads.sql`, leads inbox) is already merged in.
- **Latest commit:** `bf477b2` (migration fix), plus dry-run queue, admin queue
  panel and local admin queue tests.
- **Action:** Aviv approves `git push`, then opens a PR to `main`. CI `verify`
  runs lint, typecheck, unit tests and the Linux `pages:build`.
- **Check:** CI run is green. Local checks already pass: typecheck, lint,
  `npm test` 62/62, local e2e 10 passed / 5 skipped.

## 2. Remote D1 migrations (`0003` and `0004`)

Aviv or Antigravity runs these in order. Read-only first.

```bash
# Preflight (read-only)
npx wrangler d1 execute nomadhub-db --remote --command "SELECT name FROM d1_migrations ORDER BY id"
npx wrangler d1 execute nomadhub-db --remote --command "PRAGMA table_info(providers)"

# Optional backup
npx wrangler d1 export nomadhub-db --remote --output=nomadhub-db-backup-$(date +%F).sql

# Apply
npx wrangler d1 migrations apply nomadhub-db --remote

# Verify (read-only)
npx wrangler d1 execute nomadhub-db --remote --command "SELECT name FROM d1_migrations ORDER BY id"
npx wrangler d1 execute nomadhub-db --remote --command "SELECT COUNT(*) AS n FROM lead_inquiries"
npx wrangler d1 execute nomadhub-db --remote --command "SELECT status, COUNT(*) AS n FROM notification_queue GROUP BY status"
```

- **What changes:** creates `lead_inquiries` (+1 index) and `notification_queue`
  (+2 indexes); records the migration names in `d1_migrations`. It zeroes
  `rating_avg`/`review_count` on providers with no rows in `reviews`.
- **What does not change:** `0002` is a no-op now, and `0001` already includes
  `providers.website_url`. No rows are added to `notification_queue`. Nothing
  is sent.
- **Safety:** the chain was checked on a fresh local D1, on a DB that already
  applied the old `0001`/`0002`, and on a DB with tables but no `d1_migrations`
  history. All end with the same schema. See the verdict in
  `docs/LAUNCH_RUNBOOK.md` step 2.4.

## 3. Deploy

- **Action:** Aviv approves the deploy (CI deploy on `main`, or Cloudflare
  Pages project `colombase` from `main` after the PR merges).
- **Build values:** build command `npm run pages:build`, output
  `.vercel/output/static`, `NODE_VERSION=22`, `NEXT_PUBLIC_APP_URL` set for the
  build (`https://colombase.pages.dev` now; `https://colombase.co` only after
  the domain is in Cloudflare).
- **Verify after:** `GET https://colombase.pages.dev/api/health` shows
  `ok: true` and `database: cloudflare-d1`; `/en/admin` shows the read-only
  Dry-Run Notification Queue panel for an admin, and returns 401/redirect for
  others; `/api/admin/notification-queue` returns 401 without login.
- **Later (not blocking):** custom domain `colombase.co`, Google OAuth keys and
  the escrow cron worker.

## 4. `RESEND_API_KEY` and email send enablement

- **Action:** Aviv creates the Resend account and domain records, then sets
  `RESEND_API_KEY` (and confirms `EMAIL_FROM`) on Pages.
- **Important:** the notification queue stays `status = 'dry_run'`. Real
  sending is not built. A separate build and approval is needed before any
  queue row can move to `queued`/`sent`.
- **Check after:** health/secret-name check only. No test email to a real
  client without Aviv's approval.

## 5. PayPal sandbox keys

- **Action:** Aviv provides sandbox app keys and sets `PAYPAL_CLIENT_ID`,
  `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV=sandbox` (local first, then Pages
  Preview if wanted).
- **Then:** local escrow e2e can run with
  `E2E_PAYPAL_CONFIGURED=true` to cover the 5 currently skipped tests.
- **Live switch is separate:** `PAYPAL_ENV=live` only after sandbox passes,
  legal review is done and `0003`/`0004` are applied remotely.

---

## Not in this list

- Buying a domain or adding DNS (step 1 of the runbook).
- Google OAuth keys and redirects.
- Deploying the escrow cron worker.
- Publishing any marketing draft (Instagram, Pinterest, YouTube Shorts).
- Provider outreach or commission agreements.

All five items above are local-ready. None was executed by Buffy.
