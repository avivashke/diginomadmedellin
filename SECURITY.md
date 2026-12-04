# Security Policy

## Reporting a Vulnerability
If you discover a security or privacy issue in **ColomBase**, please report it responsibly to **Aviv Ashkenazi** at **avivashke95@gmail.com** instead of opening a public issue.

- **Contact:** `avivashke95@gmail.com`
- **Preferred Languages:** Hebrew (`he`), English (`en`), Spanish (`es`)
- **Initial Acknowledgement:** Within 72 hours.

## Security Controls
- `SESSION_SECRET` is required in production (no hardcoded secret fallback).
- Demo account seeding and unauthenticated demo links are disabled in production unless explicitly opted into via `ENABLE_DEMO_SEED` / `ALLOW_DEMO_AUTH_LINKS`.
- Meta WhatsApp webhook payloads require HMAC-SHA256 (`X-Hub-Signature-256`) verification against `WHATSAPP_APP_SECRET`.
- Mutating API routes validate same-origin requests, rate limits, and decoded base64 file sizes.
- Security headers (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy) enforced via `next.config.mjs` and `public/_headers`.
