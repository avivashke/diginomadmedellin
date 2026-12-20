# Prioritized Post-MVP Backlog

## P0 — Pre-Money / Production Readiness
1. **Colombian Legal Review:** Have Terms of Service & Ley 1581 Privacy Policy reviewed by a Colombian attorney before live payments.
2. **Stripe Connect Live Onboarding:** Wire Express/Standard Connect account onboarding for providers so payouts transfer automatically on escrow release.
3. **Cloudflare R2 Document Storage:** Migrate `provider_documents` from D1 base64 to Cloudflare R2 private buckets with short-lived signed URLs and automatic deletion on rejection.
4. **Cron Auto-Release Worker (done):** `POST /api/cron/release-escrow` releases held escrows past `auto_release_at`, called daily by `workers/escrow-cron` (Cloudflare Cron Trigger, Bearer `CRON_SECRET`). Disputed bookings are never auto-released. See `docs/DEPLOYMENT.md`.

## P1 — Growth & Conversion
5. **Wompi / PayU Payment Adapter:** Implement `WompiPaymentProvider` behind the existing `PaymentProvider` interface for COP / PSE / Bancolombia payments.
6. **Live Google OAuth2 Callback (code done):** `/api/auth/google` + `/api/auth/google/callback` implement full PKCE (RFC 7636 S256) and stay disabled until `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are set in Pages. Setup: `docs/DEPLOYMENT.md`.
7. **WhatsApp Two-Way Notifications:** Send booking confirmations and quote alerts directly to providers via Meta WhatsApp Cloud API.
8. **Calendar Availability Slots:** Allow providers to connect Google Calendar or set weekly bookable time windows.

## P2 — Multi-City Expansion
9. **Activate Bogotá, Cartagena, and Cali:** Enable `cities.active = 1` in D1 and seed local neighborhoods and founding providers.
10. **Referral & Affiliate Codes:** Track hostel/coworking referral codes on Relocation Bundle checkouts.
