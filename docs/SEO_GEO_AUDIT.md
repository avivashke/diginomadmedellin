# SEO · GEO Audit and Actions (21 December 2026)

Scope: live site `https://colombase.pages.dev` (read-only checks) and this branch
`feat/escrow-cron-google-oauth-seo`. No deploy, no publishing, no spend.

## 1. Live evidence (read-only)

| Check | Result |
| --- | --- |
| `GET /api/health` | `ok: true`, `database: cloudflare-d1`, 20 providers, 10 categories, 3 bundles, `paymentsMode: direct_quote` |
| `GET /robots.txt` | 200. Private areas blocked, AI crawlers allowed. `Host` and `Sitemap` say `https://colombase.co` |
| `GET /sitemap.xml` | 200. All URLs use `https://colombase.co`. Old deploy also emits `lastmod` (current code does not) |
| Canonical in `/en` HTML | `https://colombase.pages.dev/en` |
| JSON-LD in `/en` HTML | `Organization`, `WebSite`, `FAQPage` present. Entity URLs use `https://colombase.pages.dev` |
| `GET /llms.txt` | 200, but **stale**. It says card payments via Stripe Connect / Wompi / PayU. Current code does not use these |
| `GET /en`, `/en/auth/signup` | 200 |
| `GET /api/bookings` (no login) | 500 (the 401 fix is not live) |

## 2. Findings, ranked by impact / effort

| Pri | Finding | Impact | Effort | Status |
| --- | --- | --- | --- | --- |
| P0 | Host mismatch: live robots and sitemap use `colombase.co`; live canonical and JSON-LD use `colombase.pages.dev`. Search engines see two hosts. Root cause: static robots/sitemap build without `NEXT_PUBLIC_APP_URL` and fall back to `colombase.co` | High | Low | **Fixed in code.** Fallback is now `https://colombase.pages.dev` in `src/lib/seo.ts` and `src/app/layout.tsx`. Needs deploy (Aviv approval) |
| P0 | `llms.txt` is stale on live (says Stripe/Wompi/PayU) and in repo it used the `colombase.co` host | High | Low | **Fixed in repo** `public/llms.txt`: current host, `direct_quote` truth, PayPal-when-enabled, 20 providers, no zero-rating citation. Needs deploy |
| P0 | Unauthenticated `GET /api/bookings` returns 500 on live | Medium | Low | Blocked by A10 (Antigravity commit `e283747` is not in this clone). Do not duplicate |
| P1 | No Google Search Console / Bing Webmaster verification | High | Low | Blocked: needs Aviv account access and `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` (A5/A6) |
| P1 | No editorial guides hub (long-tail questions: visa requirements, 183-day tax rule, El Poblado vs Laureles, bank account) | High | High | Not built. Next SEO investment. Draft topics listed in `docs/MARKETING_PLAN.md` |
| P1 | No `sameAs` social profiles in `Organization` JSON-LD | Medium | Low | Add after Aviv approves the Instagram account |
| P1 | No real reviews on live, so no rating signals on profiles | Medium | — | Reviews are booking-gated by design. Do not invent ratings |
| P2 | `sitemap.xml` is built from seed data, not D1 | Medium | Medium | Fine while seed = live data (20 providers). Revisit when providers change in D1 |
| P2 | `llms.txt` is a static file, so host changes need an edit | Low | Low | Acceptable. Revisit after A2 custom domain |
| P2 | Support email in JSON-LD is `support@colombase.co`, which is not a live mailbox yet | Low | Low | Confirm mailbox when A2 domain is connected |
| P2 | No UTM capture or marketing analytics on site | Medium | Medium | Spec in `docs/MARKETING_PLAN.md`. Not built (D1 migration numbering collides with Antigravity `0003_leads.sql`) |

## 3. What is already strong in code

- Canonical + `hreflang` (en / es / he / x-default) on every page, with OG alternates.
- Sitemap with `xhtml:link` alternates for home, providers, bundles, FAQ, cities, 10 categories, approved providers, legal pages × 3 locales.
- `robots.txt` explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-SearchBot, Google-Extended, Applebot, CCBot and others; blocks private areas.
- JSON-LD: `Organization`, `WebSite` + `SearchAction`, `FAQPage` on home, FAQ, categories, bundles; `BreadcrumbList`; `ItemList`; `OfferCatalog`; `LocalBusiness` with `Offer`/`Service`, `aggregateRating` and `Review` only when data exists.
- Answer-first blocks and curated FAQs in all 3 languages, checked against seed prices by `tests/seo.test.ts`.
- `llms.txt` gives a compact fact sheet with citations.

## 4. Safe changes made in this pass

1. `src/lib/seo.ts`: `FALLBACK_SITE_URL` = `https://colombase.pages.dev`.
2. `src/app/layout.tsx`: metadata fallback origin = `https://colombase.pages.dev`.
3. `public/llms.txt`: host updated to `colombase.pages.dev`; payment facts match the current truth (`direct_quote` live, PayPal when keys are set); 20 providers; rule not to cite zero ratings.
4. `docs/SEO.md`: fallback note updated.
5. `docs/MARKETING_PLAN.md`, `docs/INSTAGRAM_AI_CHANNEL_DRAFTS.md`, `docs/PAYMENT_JOURNEY_STATUS.md`: new planning and verification docs.

## 5. Verification after deploy (read-only)

```bash
curl -s https://colombase.pages.dev/robots.txt | tail -3      # expect pages.dev host and sitemap
curl -s https://colombase.pages.dev/sitemap.xml | head -5     # expect pages.dev URLs
curl -s https://colombase.pages.dev/en | grep -o 'rel="canonical" href="[^"]*"'
curl -s https://colombase.pages.dev/llms.txt | head -12       # expect direct_quote wording, no Stripe
curl -s -o /dev/null -w "%{http_code}\n" https://colombase.pages.dev/api/bookings   # expect 401 after merge
```

Then: validate `/en`, `/en/faq`, `/en/providers/<slug>` in Rich Results Test; submit `sitemap.xml` in Search Console and Bing Webmaster Tools.
