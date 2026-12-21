import type { MetadataRoute } from "next";
import { LOCALES, DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { SEED_CATEGORIES, SEED_CITIES, SEED_PROVIDERS } from "@/lib/db/seed-data";
import { siteUrl } from "@/lib/seo";

type Entry = MetadataRoute.Sitemap[number];

/**
 * Every public URL, in every locale, with x-default + hreflang alternates so
 * Google, Bing and AI answer engines resolve the correct language version.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const entries: Entry[] = [];

  const alternates = (path: string) => {
    const languages: Record<string, string> = {};
    for (const locale of LOCALES) languages[locale] = `${base}/${locale}${path}`;
    languages["x-default"] = `${base}/${DEFAULT_LOCALE}${path}`;
    return languages;
  };

  const push = (
    path: string,
    locale: Locale,
    changeFrequency: Entry["changeFrequency"],
    priority: number
  ) => {
    entries.push({
      url: `${base}/${locale}${path}`,
      changeFrequency,
      priority,
      alternates: { languages: alternates(path) },
    });
  };

  for (const locale of LOCALES) {
    push("", locale, "daily", 1);
    push("/providers", locale, "daily", 0.9);
    push("/bundles", locale, "weekly", 0.85);
    push("/faq", locale, "monthly", 0.8);

    for (const city of SEED_CITIES) {
      push(`/cities/${city.slug}`, locale, "weekly", city.active ? 0.85 : 0.4);
    }

    for (const category of SEED_CATEGORIES) {
      push(`/categories/${category.slug}`, locale, "weekly", 0.75);
    }

    for (const provider of SEED_PROVIDERS.filter((p) => p.status === "approved")) {
      push(`/providers/${provider.slug}`, locale, "weekly", 0.7);
    }

    push("/legal/terms", locale, "yearly", 0.2);
    push("/legal/privacy", locale, "yearly", 0.2);
    push("/legal/accessibility", locale, "yearly", 0.2);
    push("/legal/cancel", locale, "yearly", 0.2);
  }

  return entries;
}
