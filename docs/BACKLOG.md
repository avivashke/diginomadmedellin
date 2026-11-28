# Prioritized Post-MVP Backlog

## P0 — Pre-Money / Production Readiness
1. **Colombian Legal Review:** Have Terms of Service & Ley 1581 Privacy Policy reviewed by a Colombian attorney before live payments.
2. **Stripe Connect Live Onboarding:** Wire Express/Standard Connect account onboarding for providers so payouts transfer automatically on escrow release.
3. **Cloudflare R2 Document Storage:** Migrate `provider_documents` from D1 base64 to Cloudflare R2 private buckets with short-lived signed URLs and automatic deletion on rejection.
4. **Cron Auto-Release Worker:** Schedule a Cloudflare Cron Trigger to auto-release held escrow bookings after 14 days when no dispute is open.

## P1 — Growth & Conversion
5. **Wompi / PayU Payment Adapter:** Implement `WompiPaymentProvider` behind the existing `PaymentProvider` interface for COP / PSE / Bancolombia payments.
6. **Live Google OAuth2 Callback:** Complete `/api/auth/google` PKCE flow once `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are provisioned.
7. **WhatsApp Two-Way Notifications:** Send booking confirmations and quote alerts directly to providers via Meta WhatsApp Cloud API.
8. **Calendar Availability Slots:** Allow providers to connect Google Calendar or set weekly bookable time windows.

## P2 — Multi-City Expansion
9. **Activate Bogotá, Cartagena, and Cali:** Enable `cities.active = 1` in D1 and seed local neighborhoods and founding providers.
10. **Referral & Affiliate Codes:** Track hostel/coworking referral codes on Relocation Bundle checkouts.
