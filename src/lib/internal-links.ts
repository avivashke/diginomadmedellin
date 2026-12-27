import type { Locale } from "@/i18n/config";

export type InternalLink = { name: string; href: string };

type CategoryName = { slug: string; name_en: string; name_es: string; name_he: string; name_ru: string };

export function providersPath(locale: Locale): string {
  return `/${locale}/providers`;
}

export function bundlesPath(locale: Locale): string {
  return `/${locale}/bundles`;
}

export function faqPath(locale: Locale): string {
  return `/${locale}/faq`;
}

export function categoryPath(locale: Locale, slug: string): string {
  return `/${locale}/categories/${slug}`;
}

export function cityPath(locale: Locale, slug: string): string {
  return `/${locale}/cities/${slug}`;
}

export function providerPath(locale: Locale, slug: string): string {
  return `/${locale}/providers/${slug}`;
}

export function localizedCategoryName(locale: Locale, category: CategoryName): string {
  return locale === "he"
    ? category.name_he
    : locale === "es"
      ? category.name_es
      : locale === "ru"
        ? category.name_ru
        : category.name_en;
}

export function allCategoryLinks(
  locale: Locale,
  categories: CategoryName[],
  limit = 10
): InternalLink[] {
  return categories.slice(0, limit).map((category) => ({
    name: localizedCategoryName(locale, category),
    href: categoryPath(locale, category.slug),
  }));
}

export function relatedCategoryLinks(
  locale: Locale,
  categories: CategoryName[],
  currentSlug: string,
  limit = 4
): InternalLink[] {
  return allCategoryLinks(
    locale,
    categories.filter((category) => category.slug !== currentSlug),
    limit
  );
}

export function relatedProviderLinks(
  locale: Locale,
  providers: Array<{ slug: string; display_name: string }>,
  currentSlug: string,
  limit = 4
): InternalLink[] {
  return providers
    .filter((provider) => provider.slug !== currentSlug)
    .slice(0, limit)
    .map((provider) => ({
      name: provider.display_name,
      href: providerPath(locale, provider.slug),
    }));
}
