import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { LOCALES } from "@/i18n/config";
import { SEED_BUNDLES, SEED_CATEGORIES, SEED_CITIES, SEED_PROVIDERS } from "@/lib/db/seed-data";
import { faqItems } from "@/content/faq";
import { bundleFaqs, categoryFaqs, categoryHeading, categoryIntro } from "@/content/service-faq";
import {
  faqJsonLd,
  localBusinessJsonLd,
  organizationJsonLd,
  pageMetadata,
  seoCopy,
  serviceCatalogJsonLd,
  siteUrl,
  websiteJsonLd,
} from "@/lib/seo";
import {
  allCategoryLinks,
  bundlesPath,
  categoryPath,
  cityPath,
  faqPath,
  localizedCategoryName,
  providerPath,
  providersPath,
  relatedCategoryLinks,
  relatedProviderLinks,
} from "@/lib/internal-links";

const BASE = siteUrl();
const PRIVATE_PATH = /\/(dashboard|provider|admin|settings|bookings|auth|api)(\/|$)/;

describe("SEO metadata, canonical and hreflang", () => {
  it("emits canonical, hreflang en/es/he/ru/x-default and OG locale alternates per page", () => {
    for (const locale of ["en", "es", "he", "ru"] as const) {
      const meta = pageMetadata({
        locale,
        path: "/providers/colombian-passport-visas",
        title: "Test title",
        description: "Test description",
      });
      expect(meta.alternates?.canonical).toBe(`${BASE}/${locale}/providers/colombian-passport-visas`);
      const languages = (meta.alternates?.languages ?? {}) as Record<string, string>;
      expect(Object.keys(languages).sort()).toEqual(["en", "es", "he", "ru", "x-default"]);
      expect(languages["x-default"]).toBe(`${BASE}/en/providers/colombian-passport-visas`);
      expect(languages[locale]).toBe(meta.alternates?.canonical);

      const og = meta.openGraph as { url?: string; locale?: string; alternateLocale?: string[]; images?: unknown[] };
      expect(og.url).toBe(meta.alternates?.canonical);
      expect(og.images?.length).toBe(1);
      expect(og.alternateLocale?.length).toBe(3);
      expect(og.alternateLocale).not.toContain(og.locale);
      expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    }
  });

  it("maps home paths without a trailing slash and keeps x-default on English", () => {
    const meta = pageMetadata({ locale: "he", path: "", title: "T", description: "D", absoluteTitle: true });
    expect(meta.alternates?.canonical).toBe(`${BASE}/he`);
    expect((meta.alternates?.languages as Record<string, string>)["x-default"]).toBe(`${BASE}/en`);
    expect(meta.title).toEqual({ absolute: "T" });
  });

  it("marks filtered search pages noindex, follow", () => {
    const meta = pageMetadata({
      locale: "en",
      path: "/providers",
      title: "T",
      description: "D",
      noindex: true,
    });
    expect(meta.robots).toMatchObject({ index: false, follow: true });
    const og = meta.openGraph as { url?: string };
    expect(og.url).toBe(`${BASE}/en/providers`);
  });

  it("has localized copy for every locale", () => {
    const titles = LOCALES.map((l) => seoCopy(l).homeTitle);
    expect(new Set(titles).size).toBe(LOCALES.length);
    for (const locale of LOCALES) {
      const copy = seoCopy(locale);
      expect(copy.homeDescription.length).toBeGreaterThan(60);
      expect(copy.bundlesTitle.length).toBeGreaterThan(10);
      expect(copy.keywords.length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("Sitemap and robots", () => {
  it("lists every public URL in all locales with hreflang alternates and no lastmod noise", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    const approvedProviders = SEED_PROVIDERS.filter((p) => p.status === "approved");

    const fixedPaths = [
      "",
      "/providers",
      "/bundles",
      "/faq",
      "/legal/terms",
      "/legal/privacy",
      "/legal/accessibility",
      "/legal/cancel",
    ];
    const expectedCount =
      LOCALES.length *
      (fixedPaths.length + SEED_CITIES.length + SEED_CATEGORIES.length + approvedProviders.length);
    expect(entries.length).toBe(expectedCount);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain(`${BASE}/en/legal/cancel`);
    expect(urls).toContain(`${BASE}/he/legal/accessibility`);

    for (const locale of LOCALES) {
      for (const path of fixedPaths) {
        expect(urls).toContain(`${BASE}/${locale}${path}`);
      }
      for (const category of SEED_CATEGORIES) {
        expect(urls).toContain(`${BASE}/${locale}/categories/${category.slug}`);
      }
      for (const provider of approvedProviders) {
        expect(urls).toContain(`${BASE}/${locale}/providers/${provider.slug}`);
      }
    }

    for (const entry of entries) {
      expect(entry.url.startsWith(`${BASE}/`)).toBe(true);
      expect(entry.lastModified).toBeUndefined();
      const languages = entry.alternates?.languages ?? {};
      expect(Object.keys(languages).sort()).toEqual(["en", "es", "he", "ru", "x-default"]);
      const path = entry.url.slice(`${BASE}/xx`.length);
      for (const locale of LOCALES) {
        expect(languages[locale]).toBe(`${BASE}/${locale}${path}`);
      }
      expect(languages["x-default"]).toBe(`${BASE}/en${path}`);
      expect(new URL(entry.url).pathname).not.toMatch(PRIVATE_PATH);
    }
  });

  it("allows AI answer crawlers, blocks private areas, and points to the sitemap", () => {
    const r = robots();
    expect(r.sitemap).toBe(`${BASE}/sitemap.xml`);
    expect(r.host).toBe(BASE);
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const agents = rules.map((rule) => String(rule.userAgent));
    for (const bot of ["GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Google-Extended", "CCBot"]) {
      expect(agents).toContain(bot);
    }
    for (const rule of rules) {
      const disallow = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
      for (const path of ["/api/", "/*/admin", "/*/dashboard", "/*/provider", "/*/settings", "/*/bookings", "/*/auth/"]) {
        expect(disallow).toContain(path);
      }
      expect(rule.allow).toBe("/");
    }
  });
});

describe("llms.txt indexing readiness", () => {
  it("uses the canonical host, current payment facts and no private URLs", () => {
    const txt = fs.readFileSync(path.resolve(process.cwd(), "public/llms.txt"), "utf8");
    expect(txt).toContain(`Canonical host (current): ${BASE}`);
    expect(txt).toContain(`Sitemap: ${BASE}/sitemap.xml`);
    expect(txt).toContain("direct_quote");
    // Current code does not use these payment providers.
    expect(txt).not.toMatch(/stripe|wompi|payu/i);
    // Every hard-coded URL points at the canonical host.
    for (const url of txt.match(/https:\/\/[^\s)]+/g) ?? []) {
      expect(url.startsWith(`${BASE}/`) || url === BASE).toBe(true);
    }
    // No admin, dashboard or API URL is suggested to answer engines.
    for (const line of txt.split(/\r?\n/)) {
      if (line.includes("http")) {
        expect(line).not.toMatch(PRIVATE_PATH);
      }
    }
  });
});

describe("Internal linking stays inside the sitemap", () => {
  const sitemapUrls = new Set(sitemap().map((entry) => entry.url));
  const approvedProviders = SEED_PROVIDERS.filter((p) => p.status === "approved").map((p) => ({
    slug: p.slug,
    display_name: p.displayName,
  }));

  it("points every category link at a localized, indexable sitemap URL", () => {
    for (const locale of LOCALES) {
      const links = allCategoryLinks(locale, SEED_CATEGORIES);
      expect(links.length).toBe(SEED_CATEGORIES.length);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
      for (const link of links) {
        expect(link.href).toBe(categoryPath(locale, link.href.split("/").pop() as string));
        expect(sitemapUrls.has(`${BASE}${link.href}`)).toBe(true);
        expect(link.name.length).toBeGreaterThan(2);
        expect(link.href).not.toMatch(PRIVATE_PATH);
      }
      const related = relatedCategoryLinks(locale, SEED_CATEGORIES, SEED_CATEGORIES[0].slug, 4);
      expect(related.length).toBe(4);
      expect(related.some((l) => l.href === categoryPath(locale, SEED_CATEGORIES[0].slug))).toBe(false);
    }
    expect(localizedCategoryName("en", SEED_CATEGORIES[0])).toBe(SEED_CATEGORIES[0].name_en);
    expect(localizedCategoryName("es", SEED_CATEGORIES[0])).toBe(SEED_CATEGORIES[0].name_es);
    expect(localizedCategoryName("he", SEED_CATEGORIES[0])).toBe(SEED_CATEGORIES[0].name_he);
  });

  it("points related provider links at approved provider pages in the sitemap", () => {
    for (const locale of LOCALES) {
      const current = approvedProviders[0];
      const links = relatedProviderLinks(locale, approvedProviders, current.slug, 4);
      expect(links.length).toBe(Math.min(4, approvedProviders.length - 1));
      expect(links.some((l) => l.href === providerPath(locale, current.slug))).toBe(false);
      for (const link of links) {
        expect(sitemapUrls.has(`${BASE}${link.href}`)).toBe(true);
        expect(link.href).not.toMatch(PRIVATE_PATH);
      }
    }
  });

  it("points hub links at sitemap URLs", () => {
    const city = SEED_CITIES.find((c) => c.slug === "medellin")!;
    for (const locale of LOCALES) {
      for (const href of [providersPath(locale), bundlesPath(locale), faqPath(locale), cityPath(locale, city.slug)]) {
        expect(sitemapUrls.has(`${BASE}${href}`)).toBe(true);
      }
    }
  });
});

describe("Answer-ready FAQs on service pages", () => {
  it("provides non-empty unique localized FAQs for every category", () => {
    for (const locale of LOCALES) {
      for (const category of SEED_CATEGORIES) {
        const name =
          locale === "he" ? category.name_he : locale === "es" ? category.name_es : category.name_en;
        const faqs = categoryFaqs(locale, category.slug, name, 2);
        expect(faqs.length).toBeGreaterThanOrEqual(3);
        expect(faqs.length).toBeLessThanOrEqual(4);
        expect(new Set(faqs.map((f) => f.q)).size).toBe(faqs.length);
        // Curated answers must not depend on the generic count-based fallback.
        expect(faqs.map((f) => f.a).join(" ")).not.toContain(`${name} in Medellín`);
        for (const faq of faqs) {
          expect(faq.q.length).toBeGreaterThan(10);
          expect(faq.a.length).toBeGreaterThan(80);
        }
      }
    }
  });

  it("keeps curated remaining-category answers specific and localized", () => {
    const spanish = categoryFaqs("en", "spanish-tutors", "Spanish Schools & Tutors", 1).map((f) => f.a).join(" ");
    expect(spanish).toContain("USD 180");
    expect(spanish).toContain("USD 150");
    expect(categoryFaqs("en", "certified-translation", "Certified Translation", 1).some((f) => f.a.includes("USD 35"))).toBe(true);
    expect(categoryFaqs("en", "airport-drivers", "Airport & Private Drivers", 1).some((f) => f.a.includes("USD 38"))).toBe(true);
    expect(categoryFaqs("en", "health-dental", "Healthcare & Dental", 1).some((f) => f.a.includes("USD 65"))).toBe(true);
    expect(categoryFaqs("en", "health-dental", "Healthcare & Dental", 1).some((f) => f.a.includes("USD 70"))).toBe(true);
    const cleaning = categoryFaqs("en", "cleaning-housekeeping", "Cleaning & Housekeeping", 1).map((f) => f.a).join(" ");
    expect(cleaning).toContain("USD 25");
    expect(cleaning).toContain("USD 55");
    expect(categoryFaqs("he", "certified-translation", "תרגום נוטריוני ומוסמך", 1).map((f) => f.q).join(" ")).toContain("תרגום");
    expect(categoryFaqs("es", "health-dental", "Salud y Odontología", 1).map((f) => f.q).join(" ")).toContain("EPS");
  });

  it("keeps curated top-category answers specific and localized", () => {
    const en = categoryFaqs("en", "immigration-visas", "Immigration & Visas", 2);
    const es = categoryFaqs("es", "immigration-visas", "Migración y Visas", 2);
    const he = categoryFaqs("he", "immigration-visas", "הגירה וויזות", 2);
    expect(en.map((f) => f.q).join(" ")).toContain("Digital Nomad Visa");
    expect(es.map((f) => f.q).join(" ")).toContain("Visa Nómada Digital");
    expect(he.map((f) => f.q).join(" ")).toContain("נווד דיגיטלי");
    expect(en.map((f) => f.a).join(" ")).toContain("USD 450");
    expect(categoryFaqs("en", "immigration-visas", "Immigration & Visas", 2).map((f) => f.a).join(" ")).not.toContain("work in Hebrew");
    expect(categoryFaqs("en", "legal-real-estate", "Legal & Real Estate", 1).length).toBe(3);
    const accounting = categoryFaqs("en", "accounting-tax", "Accounting & Tax", 1).map((f) => f.a).join(" ");
    expect(accounting).toContain("183");
    // Seed accounting services start at USD 100; the annual return is USD 300.
    expect(accounting).toContain("USD 100");
    expect(accounting).toContain("USD 300");
    expect(categoryFaqs("en", "relocation-housing", "Relocation & Apartments", 1).some((f) => f.a.includes("USD 790"))).toBe(true);
    const handyman = categoryFaqs("en", "home-handyman", "Handyman & Home Repair", 1).map((f) => f.a).join(" ");
    expect(handyman).toContain("USD 35");
  });

  it("has bundle FAQs and consistent FAQ page counts", () => {
    for (const locale of LOCALES) {
      const faqs = bundleFaqs(locale);
      expect(faqs.length).toBeGreaterThanOrEqual(4);
      expect(new Set(faqs.map((f) => f.q)).size).toBe(faqs.length);
      expect(faqs.every((f) => f.a.length > 80)).toBe(true);
      expect(faqItems(locale).length).toBe(10);
    }
  });

  it("localizes category headings and intros without mixed-language H1s", () => {
    expect(categoryHeading("en", "Immigration & Visas")).toBe("Immigration & Visas in Medellín");
    expect(categoryHeading("es", "Migración y Visas")).toBe("Migración y Visas en Medellín");
    expect(categoryHeading("he", "הגירה וויזות")).toBe("הגירה וויזות במדיין");
    expect(categoryIntro("en", "Immigration & Visas", 2)).toContain("2 verified");
    expect(categoryIntro("es", "Migración y Visas", 3)).toContain("3 prestadores verificados");
    expect(categoryIntro("he", "הגירה וויזות", 1)).toContain("1 בעלי מקצוע");
  });
});

describe("JSON-LD builders", () => {
  it("builds FAQPage markup that matches the visible questions", () => {
    const items = bundleFaqs("es");
    const data = faqJsonLd(items, "es") as {
      "@type": string;
      inLanguage: string;
      mainEntity: Array<{ "@type": string; name: string; acceptedAnswer: { "@type": string; text: string } }>;
    };
    expect(data["@type"]).toBe("FAQPage");
    expect(data.inLanguage).toBe("es");
    expect(data.mainEntity).toHaveLength(items.length);
    expect(data.mainEntity[0].name).toBe(items[0].q);
    expect(data.mainEntity[0].acceptedAnswer.text).toBe(items[0].a);
  });

  it("defines the Organization and localized WebSite entities", () => {
    const org = organizationJsonLd() as {
      "@type": string;
      url: string;
      logo: { url: string };
      contactPoint: Array<{ email: string }>;
    };
    expect(org["@type"]).toBe("Organization");
    expect(org.url).toBe(BASE);
    expect(org.logo.url.startsWith("https://")).toBe(true);
    expect(org.contactPoint[0].email).toContain("@");

    const site = websiteJsonLd("he") as {
      "@type": string;
      "@id": string;
      inLanguage: string;
      url: string;
      potentialAction: { target: { urlTemplate: string } };
    };
    expect(site["@type"]).toBe("WebSite");
    expect(site["@id"]).toBe(`${BASE}/#website-he`);
    expect(site.inLanguage).toBe("he");
    expect(site.url).toBe(`${BASE}/he`);
    expect(site.potentialAction.target.urlTemplate).toContain("/he/providers?q=");

    // Each locale gets its own WebSite @id so url and inLanguage never conflict.
    const ids = LOCALES.map((locale) => (websiteJsonLd(locale) as { "@id": string })["@id"]);
    expect(new Set(ids).size).toBe(LOCALES.length);
    for (const id of ids) {
      expect(id).toMatch(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/#website-(en|es|he|ru)$`));
    }
  });

  it("builds an OfferCatalog in USD for every seed bundle", () => {
    const data = serviceCatalogJsonLd({
      locale: "en",
      name: "Medellín Relocation Bundles",
      description: "Fixed-price bundles",
      services: SEED_BUNDLES.map((b) => ({
        name: b.title_en,
        description: b.description_en,
        priceUsd: b.price_cents / 100,
      })),
    }) as {
      "@type": string;
      url: string;
      itemListElement: Array<{ "@type": string; price: string; priceCurrency: string }>;
    };
    expect(data["@type"]).toBe("OfferCatalog");
    expect(data.url).toBe(`${BASE}/en/bundles`);
    expect(data.itemListElement).toHaveLength(SEED_BUNDLES.length);
    for (const offer of data.itemListElement) {
      expect(offer["@type"]).toBe("Offer");
      expect(offer.priceCurrency).toBe("USD");
      expect(offer.price).toMatch(/^\d+\.00$/);
    }
  });

  it("builds LocalBusiness markup with offers, ratings and reviews only when present", () => {
    const baseProvider = {
      id: "prov_test",
      display_name: "Test Pro",
      bio: "Licensed test provider in Medellín.",
      slug: "test-pro",
      city_name: "Medellín",
      neighborhood_name: "Laureles",
      languages: ["en", "es"],
      review_count: 2,
      rating_avg: 4.5,
    };
    const services = [
      {
        id: "svc_1",
        title: "Consultation",
        description: "One hour session",
        price_cents: 9500,
        duration_label: "1 hour",
        pricing_type: "fixed",
      },
    ];
    const reviews = [
      {
        id: "rev_1",
        rating: 5,
        comment: "Great help.",
        customer_name: "Ana",
        created_at: "2026-01-02T10:00:00Z",
      },
    ];
    const withData = localBusinessJsonLd({
      locale: "en",
      categoryName: "Accounting & Tax",
      provider: baseProvider,
      services,
      reviews,
    } as unknown as Parameters<typeof localBusinessJsonLd>[0]) as {
      "@type": string;
      url: string;
      aggregateRating?: { ratingValue: number; reviewCount: number };
      review?: Array<{ author: { name: string } }>;
      makesOffer?: Array<{ price: string; priceCurrency: string }>;
      parentOrganization: { "@id": string };
    };
    expect(withData["@type"]).toBe("LocalBusiness");
    expect(withData.url).toBe(`${BASE}/en/providers/test-pro`);
    expect(withData.parentOrganization["@id"]).toBe(`${BASE}/#organization`);
    expect(withData.aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: 4.5, reviewCount: 2, bestRating: 5, worstRating: 1 });
    expect(withData.review?.[0].author.name).toBe("Ana");
    expect(withData.makesOffer?.[0]).toMatchObject({ price: "95.00", priceCurrency: "USD" });

    const sparse = localBusinessJsonLd({
      locale: "es",
      categoryName: "Impuestos",
      provider: { ...baseProvider, review_count: 0, rating_avg: 0 },
      services: [],
      reviews: [],
    } as unknown as Parameters<typeof localBusinessJsonLd>[0]) as Record<string, unknown>;
    expect(sparse.aggregateRating).toBeUndefined();
    expect(sparse.review).toBeUndefined();
    expect(sparse.makesOffer).toBeUndefined();
  });
});
