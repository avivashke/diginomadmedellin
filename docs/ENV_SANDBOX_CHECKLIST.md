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
| `E2E_PAYPAL_CONFIGURED` | `true` to run the 5 skipped escrow e2e tests | unset |

Notes:

- `isPayPalConfigured()` needs both `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`.
  Without them the site stays in `direct_quote` mode.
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

## 5. Not done in this step

- No push, merge or deploy.
- No account creation, credit purchase or live payment.
- No test email sent. No queue row sent.
