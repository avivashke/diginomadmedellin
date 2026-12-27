import en from "./messages/en.json";
import es from "./messages/es.json";
import he from "./messages/he.json";
import ru from "./messages/ru.json";
import { DEFAULT_LOCALE, isValidLocale, type Locale } from "./config";

export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = {
  en,
  es,
  he,
  ru,
};

export function getDictionary(locale: string): Dictionary {
  const safeLocale: Locale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  return dictionaries[safeLocale];
}

export * from "./config";
