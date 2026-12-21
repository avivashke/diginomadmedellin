# ColomBase Marketing Plan — SEO/GEO, Platforms, Funnel, Cloudflare System

Date: 21 December 2026. Status: proposal and spec. No account was created, no
message was sent, and nothing was published or deployed.

## 1. Platform ranking (do not spread thin)

Ranked for ColomBase: foreign residents and movers in Medellín, trilingual,
high-intent searches ("immigration lawyer Medellín", "Digital Nomad Visa
Colombia", "English handyman Medellín").

| Rank | Platform | Why (evidence) | Cost / effort | Role | Start |
| --- | --- | --- | --- | --- | --- |
| 1 | **Google organic + AI answer engines** (site, Search Console, Bing Webmaster, `llms.txt`) | The site already has 20 providers, 10 categories, 30 service pages in 3 languages, structured data, FAQ markup and `llms.txt`. These pages answer queries people type before they spend money. AI engines cite this kind of page. | Low cash. Medium effort. | Demand capture: discovery -> listing -> quote | Now, after deploy and verification tags |
| 2 | **Instagram** (Reels + carousel guide posts, AI persona disclosed) | Visual trust for a new brand. Expats and nomads use Instagram to check local services. Reels give reach without ad spend. Drafts in `docs/INSTAGRAM_AI_CHANNEL_DRAFTS.md`. | Free. Medium effort. | Demand creation and trust: discovery -> listing | After Aviv approves the account and drafts |
| 3 | **Google Business Profile + Bing Places** | Local entity signals. Reinforces the Organization/LocalBusiness data on the site. Only use a real service area or address; do not invent one. | Free. Low effort. | Entity trust: discovery -> listing | After Aviv confirms address/service area |
| 4 | **Reddit + Facebook expat groups** (`r/medellin`, `r/digitalnomad`, Medellín expat groups) | High-intent people ask for recommendations daily. Value-first answers work; promotion gets removed. | Free. Manual. | Discovery -> listing | Aviv's own account only, manual, no automation |
| 5 | **WhatsApp Business** (inbound only) | Existing `/api/webhooks/whatsapp` routing code and one provider WhatsApp link. Highest conversion for Colombia. | Free. Low effort. | Enquiry -> booking | After a business number and Meta app exist |
| 6 | **YouTube Shorts / TikTok** (repurpose Reels) | Extra reach, but same content as Instagram. Do this later, not now. | Free. Extra effort. | Discovery | Later |

Pinterest is not part of this plan (not requested for ColomBase).

Do first: 1, 2, 3. Add 4 manually. Do 5 when a number exists. Do 6 only if
Reels perform.

## 2. Funnel and metrics

| Step | What the user does | Where | Metric | Tool now | Needed |
| --- | --- | --- | --- | --- | --- |
| Discovery | Sees a post, search result, AI answer or community reply | Search, AI engines, Instagram, communities | Impressions, Search Console clicks/impressions, AI citation count (manual prompt audit), Reels views/saves | Search Console after verification; Instagram insights | Verification tags, Instagram account |
| Listing or quote | Opens a provider, category, city or bundle page | Site | Sessions by source, listing views, quote form opens | No analytics yet | UTM capture + first-party event log (section 4) |
| Enquiry or booking | Logs in or signs up, sends quote request or booking | `/auth/signup`, `/api/bookings` | Signups, quote requests, booking requests, signup -> enquiry rate | D1 (`bookings`, `profiles`) | Event table for anonymous steps |
| Payment | Pays through PayPal (when on) or agrees a direct quote | `/api/payments/paypal` or booking thread | Paid bookings, escrow held, payment failure/cancel rate | D1 (`payments`, `bookings`) | PayPal keys (A5/A8/A11) |
| Confirmation | Gets confirmation and can see booking | `/bookings/[id]` | Confirmation shown; email delivered | In-app page only | Booking email/WhatsApp/admin alert hooks (not built) |
| Stay, review, referral | Completes booking, leaves review, comes back or refers | `/api/reviews`, `/bookings/[id]` | Completion rate, review rate, repeat customers, referral codes | D1 (`reviews`) | Referral code capture (later) |

North-star metric for the next 90 days: **paid bookings per month through
ColomBase**. Guardrail metrics: review rate, dispute rate, refund rate, average
response time, cost per booking (keep at USD 0 cash).

## 3. Content plan for SEO/GEO (ranked)

1. Deploy the host and `llms.txt` fixes, then verify Search Console and Bing. (High impact, low effort.)
2. Add 6 answer-first guides, one page per topic, in EN/ES/HE with `FAQPage` and `Article` JSON-LD and links to the matching category and providers:
   - Digital Nomad Visa Colombia 2026: documents, steps, timing, cost ranges. Link: `/categories/immigration-visas`.
   - Colombia 183-day tax rule for remote workers. Link: `/categories/accounting-tax`.
   - El Poblado vs Laureles vs Envigado for remote workers. Link: `/cities/medellin`.
   - Renting in Medellín as a foreigner: lease review checklist. Link: `/categories/legal-real-estate`.
   - Opening a Colombian bank account as a foreigner. Link: `/categories/legal-real-estate` and `/bundles`.
   - MDE airport to El Poblado: transfer options. Link: `/categories/airport-drivers`.
   Each guide cites only prices and facts already verified on the site. Add links from the guide to provider pages and back-links from category pages.
3. Add `sameAs` in `Organization` JSON-LD after the Instagram account is live.
4. Monthly GEO prompt audit: ask ChatGPT, Perplexity, Gemini and Bing Copilot 10 fixed questions ("best English-speaking immigration lawyer Medellín", "Digital Nomad Visa Colombia cost", etc.). Record whether ColomBase is cited, which URL, and whether the facts are correct. Fix wrong facts on the page that is cited.
5. Monthly action from Search Console: pages with impressions but low CTR get new titles/descriptions.

## 4. Marketing software on Cloudflare — spec

Build only after Aviv approves the build and the D1 migration number (conflict
with Antigravity `0003_leads.sql`). Human approval is required before anything
is published or sent.

### Architecture (fits the existing Cloudflare account)

| Part | Cloudflare product | Purpose | Free quota (verify in dashboard) |
| --- | --- | --- | --- |
| Admin and approval UI | Pages (existing `colombase` project) `/admin` routes, admin role only | Review queue for drafts, approve/reject, edit before publish | Pages free: 500 builds/month, unlimited requests |
| Data | D1 (existing `nomadhub-db`) new tables: `marketing_events`, `marketing_links`, `marketing_drafts`, `marketing_approvals`, `lead_contacts` | UTM events, links, drafts, approvals, consented leads | D1 free: 5 GB storage, 100k row writes/day, 5M row reads/day |
| Tracking endpoint | Pages route `/api/marketing/event` | First-party page view and conversion events, no third-party cookies | Within Pages functions limit |
| Scheduled jobs | Cloudflare Worker + Cron Trigger (new worker, e.g. `colombase-marketing`) | Weekly: pull Search Console data (after API access), produce draft post ideas and a GEO audit reminder. Writes drafts only, never publishes | Workers free: 100k requests/day; Cron Triggers included |
| Queue (optional) | Cloudflare Queues | Retry email notifications to Aviv for approval | Queues need Workers Paid (USD 5/month) — **do not buy now**. Start with Cron + D1 only |
| Link shortener / UTM | Pages route `/api/marketing/link` + `/go/[code]` | Create tagged links per post/platform, count clicks, redirect to site | No extra cost |
| Lead capture | Pages route `/api/leads` + form with explicit consent checkbox and privacy link | Store name, email, language, consent text, timestamp, UTM source. No purchase of lists. Double opt-in only if email is sent | No extra cost |

### Approval rule

1. A draft is created by Cron, by the admin, or by a person using the AI drafts file.
2. Draft state = `pending`. It cannot leave the system.
3. Aviv or an admin approves or rejects in `/admin`. Approval is stored with user id and timestamp.
4. Publishing to Instagram or any platform is **manual** by Aviv in the platform's own app. Do not automate posting or DMs (platform terms, account risk).
5. Email sends only to people who gave explicit consent, with an unsubscribe link and sender identity. Rate-limit all endpoints and log consent.

### Build steps (when approved)

1. Add migration `0004_marketing.sql` (after `0003_leads.sql` is merged) with the 5 tables and indexes.
2. Add `/api/marketing/event` (POST, rate-limited, validates event name and UTM fields), a small client script in the locale layout that stores first-touch UTM in a first-party cookie and sends page views and funnel events (`signup`, `quote_request`, `booking_request`, `payment_paid`, `review_created`).
3. Add `/go/[code]` redirect route with click logging and a safe allow-list of destinations.
4. Add `/api/leads` with consent fields, rate limit, and admin-only list.
5. Add `/admin/marketing` approval queue and KPI cards (visitors by source, signups, quote requests, paid bookings, review rate).
6. Add `workers/marketing-cron` with a weekly schedule. It writes drafts from approved templates and Search Console data only. No platform API posting.
7. Add tests for consent, rate limit, redirect allow-list and event validation. Run CI on Ubuntu.

### Costs and quotas

- Current plan: USD 0/month on Cloudflare Pages + Workers Free + D1 Free + Cron.
- Do **not** add Workers Paid, Queues, or paid analytics now.
- Resend email: free tier (about 3,000 emails/month, 100/day — verify in Resend dashboard). Needs `RESEND_API_KEY` and domain DNS (A12).

## 5. Approvals needed from Aviv

1. Approve deploy of the current branch (after A10 merge) so the SEO host fix and `llms.txt` go live.
2. Provide Search Console / Bing access or the verification token names (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`).
3. Approve the Instagram AI persona and first 10 drafts in `docs/INSTAGRAM_AI_CHANNEL_DRAFTS.md`; decide account handle, who controls login, and who approves posts.
4. Approve the marketing software build and the `0004_marketing.sql` migration (after `0003` lands). No spend needed.
5. Approve a Google Business Profile service area or address, if one will be used.
6. For WhatsApp: approve a business number and Meta WhatsApp setup (A13 area).
