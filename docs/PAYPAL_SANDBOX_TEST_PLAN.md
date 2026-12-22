# PayPal Sandbox End-to-End Test Plan

Date: 22 December 2026. Names only. No secret values are in this file.
No deploy, push, merge, account creation, live payment or send was done.
Builds on `docs/ENV_SANDBOX_CHECKLIST.md` and `docs/NEXT_REVENUE_BLOCKERS.md`.

## 1. Read-only check of the live site (22 Dec)

| Check | Result |
| --- | --- |
| `GET /api/health` | `ok: true`, `database: cloudflare-d1`, `paymentsMode: direct_quote`, `paypalConfigured: false` |
| `GET /api/bookings` (no login) | 401 |
| `GET /api/payments/paypal` (no params) | 307 to `/en/dashboard?payment=invalid` |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` locally | unset |
| Local `notification_queue` | 77 rows, all `dry_run`; sends 0 |

The live site has no PayPal keys, so it stays in `direct_quote` mode.

## 2. Code paths: direct_quote vs escrow

`isPayPalConfigured()` in `src/lib/payments/index.ts` is true only when both
`PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` are set. `PAYPAL_ENV` defaults to `sandbox`.

### direct_quote (current live mode)

- `GET /api/health` returns `paymentsMode: direct_quote`.
- Provider page `BookingPanel` defaults to "Request Free Quote". No PayPal button.
- `POST /api/bookings` always inserts booking with `status = 'requested'`,
  `escrow_status = 'unpaid'`. It returns `{ ok: true, bookingId }`.
- If a provider is linked, it adds one `notification_queue` row with `status = 'dry_run'`.
  Nothing is sent.
- Booking page hides "Pay & Hold in Escrow" and shows the direct-quote note.
- `PATCH /api/bookings/[id]` with `pay_escrow` returns 400
  "Online payment is not enabled yet...".
- `e2e/guest-journey.spec.ts` and `e2e/bundle-checkout.spec.ts` cover this mode
  (pay button hidden, 400 refusal, no external browser calls).

### escrow (when both PayPal keys are set)

1. Provider page `BookingPanel` defaults to mode `booking` ("Book via PayPal").
   Bundle page `BundleBookButton` also posts `bookingType: "bundle"`.
2. `POST /api/bookings` inserts the booking as `requested`/`unpaid`, then calls
   PayPal Orders v2 `POST /v2/checkout/orders` (USD, intent CAPTURE). It returns
   `paypalApproveUrl`. The browser redirects to PayPal.
3. PayPal cancel URL: `/{locale}/bookings/{bookingId}?payment=cancelled`.
   Booking stays `requested`/`unpaid`.
4. PayPal return URL: `GET /api/payments/paypal?token=<orderId>&bookingId=<id>&locale=<en|es|he>`.
   - No login -> 307 to `/auth/login?next=/bookings/<id>`.
   - Wrong owner (not customer, not admin) -> 307 to `?payment=forbidden`.
   - Missing booking -> `?payment=not_found`. Missing params -> `?payment=invalid`.
   - Escrow already not `unpaid` -> 307 to `?paid=1` (no second capture).
   - Booking `cancelled`/`completed` -> 307 to `?payment=unavailable`.
   - Otherwise: atomic claim to `status='confirmed'`, `escrow_status='held'`,
     `auto_release_at = now + platform_settings.auto_release_days` (default 14).
   - Calls PayPal `POST /v2/checkout/orders/{orderId}/capture`.
   - Capture fails or not `COMPLETED` -> rollback to previous status, `unpaid`,
     `auto_release_at = NULL`, 307 to `?payment=failed`.
   - Capture OK -> insert `payments` row `status='captured'`, audit
     `payment.paypal_captured`, 307 to `?paid=1`.
5. Completion: `PATCH confirm_completion` calls `releaseEscrowForBooking`
   (`src/lib/escrow/release.ts`): claim `held -> released`, `status='completed'`,
   insert `payouts` row, audit `booking.escrow_released`.
6. Refund: admin `PATCH refund`, or customer `PATCH cancel` while held, calls
   `paymentProvider.refundEscrow(...)` and sets `payments.status='refunded'`.

### Gaps found by reading the code (updated 22 Dec)

1. **Quote flow now uses PayPal.** `pay_escrow` creates a real PayPal order
   when keys and `PAYPAL_QUOTE_CHECKOUT_ENABLED` are set; the booking stays
   `unpaid` until the return callback or webhook captures the order. With keys
   but the flag off, `pay_escrow` returns 400 and records no payment.
2. **PayPal capture is labelled `paypal`.** `src/app/api/payments/paypal/route.ts`
   inserts the payments row with `provider_name = 'paypal'`. Migration
   `0005_paypal_provider.sql` allows that value. The webhook saves
   `paypal_capture_id` on the booking after capture.
3. **Refund calls PayPal; payout release does not.** With keys set,
   `refundEscrow` calls PayPal's refund API on the saved capture id. Provider
   payout release (`confirm_completion`) and auto-release are not implemented:
   they return an explicit 501 and keep the escrow held.
4. **Capture happens on browser return, or via the gated webhook.** The minimal
   webhook at `POST /api/webhooks/paypal` is off by default and behind
   `PAYPAL_WEBHOOK_ENABLED`. It saves `paypal_capture_id` after a captured
   payment.
5. **Escrow e2e specs are being updated.** They still describe the old mock
   tracker for escrow mode; the direct_quote specs are current. Escrow-mode
   assertions that need a completed capture are covered by the sandbox plan
   (steps P1-P12) and the unit tests in `tests/paypal-escrow-fake.test.ts`.

## 3. Env names Aviv must set (names only)

Local dev first:

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV` (set to `sandbox`)
- `E2E_PAYPAL_CONFIGURED` (set to `true` only for the escrow e2e run)

Pages (only after sandbox passes):

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV` (keep `sandbox` on Preview; `live` only in a separate approved step)

Do not set `ALLOW_DEMO_AUTH_LINKS=true` in production. Never commit values.

## 4. Sandbox test plan

### Aviv must do

- A1. Create a PayPal Developer account (if needed) and a sandbox REST app.
  Copy the sandbox Client ID and Secret into the local env only.
- A2. Create or use two sandbox accounts: one business (receiver) and one
  personal (buyer). Note the buyer login.
- A3. Approve the local sandbox run. No real card is used in sandbox.

### Buffy will run (after A1-A3)

- B1. Start local dev with `PAYPAL_ENV=sandbox` and both keys set. Check
  `GET http://localhost:3000/api/health` shows `paymentsMode: "paypal"` and
  `paypalConfigured: true`.
- B2. Run direct_quote regression without keys (unchanged):
  `npx vitest run` and the direct_quote e2e specs.
- B3. Run the 5 escrow e2e tests with `E2E_PAYPAL_CONFIGURED=true` and record
  which pass or fail against a real sandbox. Expect gaps 1 and 5 above.
- B4. Run one manual sandbox checkout per step below using a throwaway customer
  signup on local D1 only. Record each row's evidence.

### Steps, pass evidence, fail evidence

| Step | Action | Pass evidence | Fail evidence |
| --- | --- | --- | --- |
| P1 | Create a fixed-price service booking while logged in | Response has `paypalApproveUrl` starting `https://www.sandbox.paypal.com/`; D1 booking `requested`/`unpaid` | No approve URL; booking missing |
| P2 | Approve in PayPal sandbox as buyer | Browser returns to `/api/payments/paypal?token=...&bookingId=...`; ends on `/en/bookings/<id>?paid=1` | Error page; redirect loop |
| P3 | Check booking after return | Page shows `Status: confirmed`, `Escrow: held`; D1 `escrow_status='held'`, `auto_release_at` set | Still `requested`/`unpaid` |
| P4 | Check payment record | `payments` row `status='captured'`, `external_id` starts `paypal_`; audit `payment.paypal_captured` | No row; duplicate rows |
| P5 | Refresh the return URL | Redirects to `?paid=1`; no new capture, still one `payments` row | Second capture or error |
| P6 | Cancel path: start a new booking, cancel on PayPal | Returns to `/en/bookings/<id>?payment=cancelled`; notice "Payment was cancelled. No money was held."; booking `requested`/`unpaid`, no `payments` row | Booking `held`; payment row exists |
| P7 | Failure path: force capture failure (stub `capturePayPalOrder` to throw locally) | Returns to `?payment=failed`; notice "Payment failed or expired. No money was held."; booking back to `unpaid`, `auto_release_at` NULL | Booking stays `held`; 500 page |
| P8 | Wrong account opens the return URL | Redirects to `?payment=forbidden`; booking unchanged | Booking captured under wrong user |
| P9 | Anonymous opens the return URL | Redirects to `/en/auth/login?next=/en/bookings/<id>`; booking unchanged | Capture without login |
| P10 | Customer clicks "Confirm Completion" on held escrow | Page shows `completed`/`released`; `payouts` row exists; audit `booking.escrow_released` | Stays `held` |
| P11 | Admin refunds a held escrow (`PATCH refund`) | Booking `cancelled`/`refunded`; payments row `refunded`; audit `booking.refund` | Stays held; 403 |
| P12 | Repeat P1 on a phone width (390x844) | No horizontal overflow; same result as P1-P4 | Overflow; broken button |

### Known expected limits in sandbox (gaps 1-5)

- P10 and P11 pass as internal records, but no real PayPal refund or provider
  payout happens. Confirm in the PayPal sandbox dashboard that money stays in
  the platform account.
- Quote-flow payment now creates a real PayPal order when keys and
  `PAYPAL_QUOTE_CHECKOUT_ENABLED` are set. With keys but the flag off, it is
  refused with 400 (no mock payment).
- The automatic browser redirect to PayPal means the 5 escrow e2e tests need a
  new spec or a stub before they can pass with real keys.

## 5. Blockers

- Aviv must create the sandbox app and buyer account (A1-A3). No keys exist now.
- Local commits are not deployed yet: `b6ebdb2` -> `ad778d1` -> `c2584a5` ->
  `12811be` -> `dab139e` -> `84a7b8d` (+ this doc's commit). Push approval is
  needed before any live check of PayPal mode.
- Gaps 1-4 are code changes. They need a separate build and approval.

## Status update (22 Dec, later)

Sandbox flags set on Cloudflare Pages (production) without client ID/secret:
`PAYPAL_ENV=sandbox`, `PAYPAL_QUOTE_CHECKOUT_ENABLED=true`,
`PAYPAL_WEBHOOK_ENABLED=true`, `PAYPAL_WEBHOOK_VERIFY_STUB=true`.
`PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` remain unset.
Site redeployed via CI to bind the new secrets.
Remaining step: Aviv creates a PayPal sandbox app and supplies its
client ID and secret through a secure route (never in chat); then set
those two secrets and run the end-to-end sandbox test.
