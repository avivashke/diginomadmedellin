# Env Names and Sandbox Verification Checklist

Date: 22 December 2026. Secret **names only**. No secret values are in this file.
No deploy, push, merge, account creation or send was done.

## 1. Current queue state (local D1)

- `notification_queue` rows: 77.
- `status = dry_run`: 77. No other status exists in the table.
- No send code runs. No send path was changed.

## 2. PayPal env names

Set these on the local dev server first. Set them on Pages only after sandbox passes.

| Name | Value shape | Local now |
| --- | --- | --- |
| `PAYPAL_CLIENT_ID` | PayPal sandbox app client ID | unset |
| `PAYPAL_CLIENT_SECRET` | PayPal sandbox app secret | unset |
| `PAYPAL_ENV` | `sandbox` (default when unset) | unset |
| `E2E_PAYPAL_CONFIGURED` | `true` to run the escrow e2e specs against a local dev server with working PayPal sandbox keys | unset |
| `PAYPAL_QUOTE_CHECKOUT_ENABLED` | `true` to let quote acceptance (`pay_escrow`) create a real PayPal order | unset |
| `PAYPAL_WEBHOOK_ENABLED` | `true` to turn on `POST /api/webhooks/paypal` | unset |
| `PAYPAL_WEBHOOK_ID` | PayPal webhook ID used for real signature verification | unset |
| `PAYPAL_WEBHOOK_VERIFY_STUB` | `true` for sandbox signature stub (refused when `PAYPAL_ENV` is live) | unset |

Notes:

- `isPayPalConfigured()` needs both `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`.
  Without them the site stays in `direct_quote` mode.
- `/api/health` reports `paymentsMode` (`direct_quote` or `paypal`) and
  `paypalConfigured` (true only when both keys are present). Use `paypalConfigured`
  to confirm keys are loaded without exposing values.
- `PAYPAL_ENV=live` is a separate, later step. Use it only after sandbox passes,
  legal review is done, and migrations `0003`/`0004` are applied remotely.
- Never commit secret values. Never set `ALLOW_DEMO_AUTH_LINKS=true` in production.

## 3. Resend env names

| Name | Purpose | Local now |
| --- | --- | --- |
| `RESEND_API_KEY` | Send signup and password-reset email | unset |
| `EMAIL_FROM` | Verified sender address for Resend | unset |

Notes:

- Without `RESEND_API_KEY`, signup links show in-app only (demo mode).
- The notification queue stays `status = 'dry_run'`. Real queue sending is not built.
  It needs a separate build and approval before any row can move to `queued`/`sent`.
- Sending domain DNS records in Resend must be verified before `EMAIL_FROM` works
  for arbitrary recipients. The admin fallback sender is Resend's onboarding address.

## 4. What Aviv must enable for PayPal sandbox verification

1. Log in to the PayPal Developer Dashboard. Open Apps & Credentials. Select Sandbox.
2. Create a sandbox REST app. Copy the sandbox Client ID and Secret into local env
   only (not into git).
3. Start local dev with `PAYPAL_ENV=sandbox` and both PayPal keys set.
4. Run the 5 escrow e2e tests:
   `E2E_BASE_URL=http://localhost:3000 E2E_PAYPAL_CONFIGURED=true npx playwright test e2e/guest-journey.spec.ts e2e/bundle-checkout.spec.ts --workers=1`
5. Do one manual sandbox checkout with a sandbox buyer account. Confirm the
   PayPal return captures the order, the booking moves from `unpaid`, and a
   `payments` row is written.
6. Confirm cancel and failure paths: cancel returns `?payment=cancelled`; failure
   rolls the booking back to `unpaid`.
7. Only after steps 1-6 pass: set the same names on Pages, then switch
   `PAYPAL_ENV` to `live` in a separate approved step.

## 5. PayPal sandbox build flags (22 Dec, local only)

All new paths stay off until their flags are set. Without PayPal keys the site
stays in `direct_quote` mode and nothing changes.

- Quote checkout (`pay_escrow`): needs both keys plus `PAYPAL_QUOTE_CHECKOUT_ENABLED=true`.
  It returns `paypalApproveUrl`; the booking stays `unpaid` until the return
  callback or webhook captures the order. If keys exist but the flag is off,
  `pay_escrow` returns 400 and records no mock payment.
- Webhook (`POST /api/webhooks/paypal`): needs `PAYPAL_WEBHOOK_ENABLED=true` and
  either `PAYPAL_WEBHOOK_ID` (real verification call) or, in sandbox only,
  `PAYPAL_WEBHOOK_VERIFY_STUB=true`. The stub checks that all five PayPal
  signature headers exist; it is not a cryptographic check.
- Payments row on return and webhook now saves `provider_name = 'paypal'`.
  Migration `0005_paypal_provider.sql` allows that value. Apply it locally
  with `npm run db:migrate:local` before the first sandbox capture.
- Refund (admin `refund`, or customer `cancel` while held) calls PayPal's
  refund API on the saved capture id.
- Provider payout (`confirm_completion`, and auto-release cron) is not
  implemented. With keys set it returns an explicit 501 error and keeps the
  escrow held. No silent mock payout happens.

## 6. Not done in this step

- No push, merge or deploy.
- No account creation, credit purchase or live payment.
- No test email sent. No queue row sent.
