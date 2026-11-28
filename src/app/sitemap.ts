import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { SEED_CATEGORIES, SEED_PROVIDERS } from "@/lib/db/seed-data";
import { getAppBaseUrl } from "@/lib/notifications";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppBaseUrl();
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of LOCALES) {
    entries.push(
      { url: `${base}/${locale}`, changeFrequency: "daily", priority: 1.0 },
      { url: `${base}/${locale}/providers`, changeFrequency: "daily", priority: 0.9 },
      { url: `${base}/${locale}/bundles`, changeFrequency: "weekly", priority: 0.8 },
      { url: `${base}/${locale}/cities/medellin`, changeFrequency: "weekly", priority: 0.85 }
    );

    for (const cat of SEED_CATEGORIES) {
      entries.push({
        url: `${base}/${locale}/categories/${cat.slug}`,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }

    for (const prov of SEED_PROVIDERS.filter((p) => p.status === "approved")) {
      entries.push({
        url: `${base}/${locale}/providers/${prov.slug}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
