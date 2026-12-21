# Payment and Customer Journey — Status and Evidence

Date: 21 December 2026. No real charge was made. No test purchase was made.
No deploy was done. Evidence is from live read-only checks and code/tests in
this clone.

## 1. Current truth about PayPal

| Question | Answer | Evidence |
| --- | --- | --- |
| Is PayPal active on the live site? | **No.** | `GET https://colombase.pages.dev/api/health` returns `"paymentsMode":"direct_quote"` |
| Why? | `isPayPalConfigured()` needs both `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`. They are not set on the Pages project `colombase`. | `src/lib/payments/index.ts`; A5 in `docs/REVENUE_CHECKLIST.md` |
| Is this consistent with prior reports? | **Yes.** Earlier reports said the site stays in `direct_quote` / PayPal sandbox until Aviv sets keys and approves A8/A11. The live health check confirms it. | Live `/api/health`; `docs/REVENUE_CHECKLIST.md` A5, A8, A11 |
| Is PayPal code present? | **Yes.** Orders v2 create and capture, return callback, duplicate-callback guard, failure rollback, cancel URL, `payments` row insert. | `src/lib/payments/index.ts`, `src/app/api/bookings/route.ts`, `src/app/api/payments/paypal/route.ts` |
| Was a PayPal sandbox payment verified? | **No.** It cannot be tested until sandbox keys exist (A5/A11). | No `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` on the project |
| Is there a test for the PayPal flow? | **Yes, with mocks only.** | `tests/booking-checkout.test.ts` PayPal suite (happy path, duplicate callback, failure retry, wrong user, login redirect, locale sanitization). These are not live PayPal calls |

## 2. Journey step by step

| Step | Code path | Local test | Live check (read-only) | Status |
| --- | --- | --- | --- | --- |
| Landing | `/[locale]` | SEO tests | `GET /en` 200; canonical `colombase.pages.dev/en` | Works on live |
| Search / listing | `/providers`, `/categories/[slug]`, `/cities/[slug]`, `/bundles` | SEO tests | `/en`, `/en/auth/signup` 200 | Works (public pages) |
| Quote / booking | `POST /api/bookings` | `tests/booking-checkout.test.ts` | Not called (no test data written to live D1) | Code works in unit tests |
| Signup / login | `/api/auth/signup`, `/api/auth/login` | core tests | `GET /en/auth/signup` 200 | Signup works; verification email is demo mode (no `RESEND_API_KEY`) |
| Checkout | `POST /api/bookings` returns `paypalApproveUrl` only when PayPal is configured; `pay_escrow` PATCH is refused in `direct_quote` mode (escrow mode only) | booking-checkout tests (escrow mode + direct_quote refusal) | Not available: `direct_quote` | Blocked by A5/A8/A11 |
| PayPal return: success | `GET /api/payments/paypal` captures and holds escrow | Mocked tests pass | Not reachable without keys | Not verified live |
| PayPal failure / cancel | Failure rolls booking back to `unpaid`; cancel URL returns `?payment=cancelled` | Mocked tests pass; `paymentNotice` tests pass | Not reachable without keys | Not verified live |
| Booking / order recorded | D1 `bookings`, `payments`, `messages`, `audit_log` | Fake D1 tests | Not written | Code path present |
| Confirmation email | **No booking confirmation email is sent.** `sendNotificationEmail` is used only for signup verification and password reset | — | — | **Missing** |
| WhatsApp / admin alert | **No outbound booking alert to provider or admin.** `/api/webhooks/whatsapp` is inbound routing only | — | — | **Missing** |
| Fulfilment | `start_work` -> `confirm_completion` -> escrow release -> gated review | booking-checkout tests pass | Not run live | Code path present |

## 3. Findings that need a decision

1. **Direct-quote mode showed an escrow pay button. Fixed in repo, needs deploy.**
   On `/bookings/[id]`, when `escrow_status = unpaid` and `amount_cents > 0`,
   the page showed "Pay & Hold in Escrow". In `direct_quote` mode this called
   `pay_escrow`, which uses the internal tracker (`DirectPaymentTracker`,
   `provider_name = 'mock'`) and recorded a captured payment without taking
   money. Fix: `BookingActionsClient` gets `escrowPaymentsEnabled` from
   `isPayPalConfigured()`; in `direct_quote` mode the button is hidden and a
   short note says no payment is taken on the site. `PATCH pay_escrow` now
   returns 400 in `direct_quote` mode, so no mock captured payment is stored.
   Escrow mode (PayPal keys set) is unchanged. Covered by tests in
   `tests/booking-checkout.test.ts` (escrow suite runs with PayPal on; new
   `direct_quote mode` suite checks the 400 and no capture).
2. **Confirmation notifications are not built.** Requirement 5 expects
   confirmation email / WhatsApp / admin alert. Only signup and reset emails
   exist. Needs a small hook in `POST /api/bookings` and the PayPal callback,
   plus `RESEND_API_KEY` (A12) and/or WhatsApp keys.
3. **Live site is an older build.** It returns 500 on unauthenticated
   `GET /api/bookings`, serves stale `llms.txt` (Stripe/Wompi/PayU), and mixes
   `colombase.co` (robots/sitemap) with `colombase.pages.dev` (canonical).
   A deploy is required to pick up the repo fixes.

## 4. Checks run locally (this pass)

- `npm run typecheck`
- `npm run lint`
- `npm test` (includes booking-checkout and SEO suites)

Exact results are reported in the handoff message.
