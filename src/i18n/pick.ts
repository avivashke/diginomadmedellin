import type { Locale } from "./config";

/**
 * Helpers for picking the localized variant of a database content field.
 * Content rows carry one column per locale (name_en, name_es, name_he,
 * name_ru, ...). These helpers centralize the selection so pages never
 * hardcode a locale fallback chain.
 */

interface CategoryLike {
  name_en: string;
  name_es: string;
  name_he: string;
  name_ru: string;
  description_en: string;
  description_es: string;
  description_he: string;
  description_ru: string;
}

export function categoryName(locale: Locale, category: CategoryLike): string {
  switch (locale) {
    case "he":
      return category.name_he;
    case "es":
      return category.name_es;
    case "ru":
      return category.name_ru;
    default:
      return category.name_en;
  }
}

export function categoryDescription(locale: Locale, category: CategoryLike): string {
  switch (locale) {
    case "he":
      return category.description_he;
    case "es":
      return category.description_es;
    case "ru":
      return category.description_ru;
    default:
      return category.description_en;
  }
}

interface ProviderCategoryLike {
  category_name_en: string;
  category_name_es: string;
  category_name_he: string;
  category_name_ru: string;
}

export function providerCategoryName(locale: Locale, provider: ProviderCategoryLike): string {
  switch (locale) {
    case "he":
      return provider.category_name_he;
    case "es":
      return provider.category_name_es;
    case "ru":
      return provider.category_name_ru;
    default:
      return provider.category_name_en;
  }
}

interface BundleLike {
  title_en: string;
  title_es: string;
  title_he: string;
  title_ru: string;
  description_en: string;
  description_es: string;
  description_he: string;
  description_ru: string;
}

export function bundleTitle(locale: Locale, bundle: BundleLike): string {
  switch (locale) {
    case "he":
      return bundle.title_he;
    case "es":
      return bundle.title_es;
    case "ru":
      return bundle.title_ru;
    default:
      return bundle.title_en;
  }
}

export function bundleDescription(locale: Locale, bundle: BundleLike): string {
  switch (locale) {
    case "he":
      return bundle.description_he;
    case "es":
      return bundle.description_es;
    case "ru":
      return bundle.description_ru;
    default:
      return bundle.description_en;
  }
}

interface BundleItemLike {
  label_en: string;
  label_es: string;
  label_he: string;
  label_ru: string;
}

export function bundleItemLabel(locale: Locale, item: BundleItemLike): string {
  switch (locale) {
    case "he":
      return item.label_he;
    case "es":
      return item.label_es;
    case "ru":
      return item.label_ru;
    default:
      return item.label_en;
  }
}
