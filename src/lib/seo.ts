import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";
import { getAppBaseUrl } from "@/lib/notifications";
import type { ProviderWithJoins, ReviewRow, ServiceRow } from "@/lib/db/types";

export const SITE_NAME = "ColomBase";
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_ALT =
  "ColomBase — verified local experts for digital nomads and expats in Medellín, Colombia";

const FALLBACK_SITE_URL = "https://colombase.pages.dev";

/** Canonical site origin (no trailing slash). Prefers NEXT_PUBLIC_APP_URL. */
export function siteUrl(): string {
  const configured = getAppBaseUrl().replace(/\/$/, "");
  if (configured && !configured.includes("localhost") && !configured.includes("127.0.0.1")) {
    return configured;
  }
  return FALLBACK_SITE_URL;
}

export function localePath(locale: Locale, path = ""): string {
  const clean = path === "/" ? "" : path;
  return `${siteUrl()}/${locale}${clean}`;
}

export const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  es: "es_CO",
  he: "he_IL",
  ru: "ru_RU",
};

export const OG_IMAGE = {
  url: OG_IMAGE_PATH,
  width: 1200,
  height: 630,
  alt: OG_IMAGE_ALT,
};

export interface LocaleSeoCopy {
  homeTitle: string;
  homeDescription: string;
  homeAnswer: string;
  providersTitle: string;
  providersDescription: string;
  bundlesTitle: string;
  bundlesDescription: string;
  faqTitle: string;
  faqDescription: string;
  cityTitle: (city: string) => string;
  cityDescription: (city: string) => string;
  categoryTitle: (category: string) => string;
  categoryDescription: (category: string, count: number) => string;
  providerTitle: (name: string, category: string, city: string) => string;
  providerDescription: (name: string, category: string, city: string, price: string) => string;
  labels: {
    home: string;
    providers: string;
    bundles: string;
    faq: string;
    city: string;
    organization: string;
    contact: string;
  };
  keywords: string[];
}

export const SEO_COPY: Record<Locale, LocaleSeoCopy> = {
  en: {
    homeTitle: "Verified Local Pros in Medellín for Digital Nomads & Expats",
    homeDescription:
      "Compare 20 vetted immigration lawyers, CPAs, handymen, Spanish tutors, drivers and relocation concierges in Medellín. Transparent USD prices, escrow-protected bookings, English · Spanish · Hebrew · Russian.",
    homeAnswer:
      "ColomBase is a multilingual marketplace that connects foreigners living in or moving to Medellín with identity-verified Colombian service providers — immigration lawyers, accountants, real-estate attorneys, handymen, Spanish tutors, sworn translators, private drivers, dentists and cleaners. Every provider is manually vetted, prices are published in USD, and payments stay in escrow until the job is done.",
    providersTitle: "Verified Service Providers in Medellín — Prices & Languages",
    providersDescription:
      "Filter vetted Medellín providers by category, neighborhood (El Poblado, Laureles, Envigado, Belén, Sabaneta, Centro), spoken language, budget and rating. Fixed USD prices and escrow protection.",
    bundlesTitle: "Medellín Relocation Bundles — Visa, Housing & Soft-Landing Packages",
    bundlesDescription:
      "Fixed-price relocation packages for Medellín: airport pickup, SIM card, vetted apartment search, Digital Nomad Visa filing and remote-work apartment setup — one guaranteed price, escrow protected.",
    faqTitle: "ColomBase FAQ — Verification, Escrow, Pricing & Visas in Colombia",
    faqDescription:
      "Answers about how ColomBase verifies local providers in Medellín, how escrow payments and the 12% fee work, which languages and neighborhoods are covered, and how Digital Nomad Visa filings are handled.",
    cityTitle: (city) => `Verified Local Services in ${city} for Expats & Digital Nomads`,
    cityDescription: (city) =>
      `Browse vetted immigration lawyers, accountants, handymen, tutors, drivers and relocation concierges across ${city}'s top expat neighborhoods — fixed USD pricing and escrow protection.`,
    categoryTitle: (category) => `${category} in Medellín — Vetted Providers & USD Prices`,
    categoryDescription: (category, count) =>
      `${count} verified ${category.toLowerCase()} providers in Medellín, Colombia. Compare prices, languages, neighborhoods and escrow-protected bookings on ColomBase.`,
    providerTitle: (name, category, city) => `${name} — ${category} in ${city}`,
    providerDescription: (name, category, city, price) =>
      `${name} is a verified ${category.toLowerCase()} provider in ${city}, Colombia. Services from ${price}, transparent USD pricing and escrow-protected booking.`,
    labels: {
      home: "Home",
      providers: "Providers",
      bundles: "Relocation Bundles",
      faq: "FAQ",
      city: "Medellín Directory",
      organization: "ColomBase",
      contact: "Support",
    },
    keywords: [
      "Medellín services for expats",
      "verified providers Medellín",
      "digital nomad Medellín",
      "immigration lawyer Medellín",
      "Digital Nomad Visa Colombia",
      "English speaking handyman Medellín",
      "Spanish tutor Medellín",
      "relocation concierge Medellín",
      "Hebrew speaking services Colombia",
    ],
  },
  es: {
    homeTitle: "Profesionales locales verificados en Medellín para nómadas y expats",
    homeDescription:
      "Compara abogados de inmigración, contadores, técnicos, profesores de español, conductores y concierges de reubicación verificados en Medellín. Precios claros en USD, pagos en escrow y atención en inglés, español, hebreo y ruso.",
    homeAnswer:
      "ColomBase es un marketplace multilingüe que conecta a extranjeros que viven o llegan a Medellín con prestadores de servicios colombianos verificados: abogados de inmigración, contadores, abogados inmobiliarios, técnicos, profesores de español, traductores oficiales, conductores privados, odontólogos y personal de limpieza. Cada perfil se revisa manualmente, los precios se publican en USD y el pago queda en escrow hasta terminar el servicio.",
    providersTitle: "Prestadores verificados en Medellín — Precios e idiomas",
    providersDescription:
      "Filtra prestadores verificados de Medellín por categoría, barrio (El Poblado, Laureles, Envigado, Belén, Sabaneta, Centro), idioma, presupuesto y calificación. Precios fijos en USD y protección escrow.",
    bundlesTitle: "Paquetes de reubicación en Medellín — Visa, vivienda y llegada",
    bundlesDescription:
      "Paquetes de precio fijo para llegar a Medellín: recogida en el aeropuerto, SIM local, búsqueda de apartamento verificada, trámite de Visa Nómada Digital y adecuación de tu apartamento para trabajar.",
    faqTitle: "Preguntas frecuentes de ColomBase — Verificación, escrow y visas",
    faqDescription:
      "Respuestas sobre cómo ColomBase verifica a los prestadores en Medellín, cómo funcionan el escrow y la comisión del 12%, qué idiomas y barrios cubrimos y cómo se tramita la Visa Nómada Digital.",
    cityTitle: (city) => `Servicios locales verificados en ${city} para expats y nómadas`,
    cityDescription: (city) =>
      `Encuentra abogados, contadores, técnicos, profesores y concierges verificados en los mejores barrios de ${city} — precios fijos en USD y pago en escrow.`,
    categoryTitle: (category) => `${category} en Medellín — Prestadores verificados y precios en USD`,
    categoryDescription: (category, count) =>
      `${count} prestadores verificados de ${category.toLowerCase()} en Medellín, Colombia. Compara precios, idiomas, barrios y reserva con protección escrow en ColomBase.`,
    providerTitle: (name, category, city) => `${name} — ${category} en ${city}`,
    providerDescription: (name, category, city, price) =>
      `${name} es un prestador verificado de ${category.toLowerCase()} en ${city}, Colombia. Servicios desde ${price}, precios claros en USD y reserva con escrow.`,
    labels: {
      home: "Inicio",
      providers: "Prestadores",
      bundles: "Paquetes de reubicación",
      faq: "Preguntas frecuentes",
      city: "Directorio de Medellín",
      organization: "ColomBase",
      contact: "Soporte",
    },
    keywords: [
      "servicios para expats en Medellín",
      "profesionales verificados Medellín",
      "nómada digital Medellín",
      "abogado de inmigración Medellín",
      "visa nómada digital Colombia",
      "técnico que habla inglés Medellín",
      "profesor de español Medellín",
      "concierge de reubicación Medellín",
      "servicios en hebreo Colombia",
    ],
  },
  he: {
    homeTitle: "בעלי מקצוע מקומיים מאומתים במדיין לנוודים דיגיטליים ומתיישבים",
    homeDescription:
      "השוואת עורכי דין להגירה, רואי חשבון, הנדימן, מורי ספרדית, נהגים וקונסיירז' רילוקיישן מאומתים במדיין. מחירים שקופים בדולר, תשלום בנאמנות (Escrow) וממשק בעברית, אנגלית, ספרדית ורוסית.",
    homeAnswer:
      "ColomBase היא זירת שירותים רב־לשונית שמחברת ישראלים וזרים החיים במדיין או עוברים אליה עם בעלי מקצוע קולומביאנים מאומתים: עורכי דין להגירה, רואי חשבון, עורכי דין לנדל\"ן, הנדימן, מורי ספרדית, מתרגמים מוסמכים, נהגים פרטיים, רופאי שיניים ומנקי דירות. כל בעל מקצוע נבדק ידנית, המחירים מפורסמים בדולר, והתשלום נשמר בנאמנות עד לסיום העבודה.",
    providersTitle: "בעלי מקצוע מאומתים במדיין — מחירים ושפות",
    providersDescription:
      "סינון בעלי מקצוע מאומתים במדיין לפי קטגוריה, שכונה (פובלאדו, לאורלס, אנויגאדו, בלן, סבנטה, סנטרו), שפה, תקציב ודירוג. מחירים קבועים בדולר והגנת Escrow.",
    bundlesTitle: "חבילות רילוקיישן למדיין — ויזה, דיור ונחיתה רכה",
    bundlesDescription:
      "חבילות במחיר קבוע למעבר למדיין: איסוף משדה התעופה, סים מקומי, חיפוש דירה מאומת, הגשת ויזת נוודים דיגיטליים והכנת הדירה לעבודה מרחוק.",
    faqTitle: "שאלות נפוצות על ColomBase — אימות, Escrow, מחירים וויזות",
    faqDescription:
      "תשובות על אופן אימות בעלי המקצוע במדיין, איך עובד תשלום ה-Escrow ועמלת הפלטפורמה (12%), אילו שפות ושכונות מכוסות ואיך מטופלת בקשת ויזת נווד דיגיטלי.",
    cityTitle: (city) => `שירותים מקומיים מאומתים ב${city} לזרים ולנוודים דיגיטליים`,
    cityDescription: (city) =>
      `עורכי דין, רואי חשבון, הנדימן, מורים וקונסיירז' מאומתים בשכונות המובילות של ${city} — מחירים קבועים בדולר והגנת Escrow.`,
    categoryTitle: (category) => `${category} במדיין — בעלי מקצוע מאומתים ומחירים בדולר`,
    categoryDescription: (category, count) =>
      `${count} בעלי מקצוע מאומתים בתחום ${category} במדיין, קולומביה. השוואת מחירים, שפות, שכונות והזמנה עם הגנת Escrow ב-ColomBase.`,
    providerTitle: (name, category, city) => `${name} — ${category} ב${city}`,
    providerDescription: (name, category, city, price) =>
      `${name} הוא בעל מקצוע מאומת בתחום ${category} ב${city}, קולומביה. שירותים החל מ-${price}, מחירים שקופים בדולר והזמנה עם Escrow.`,
    labels: {
      home: "דף הבית",
      providers: "בעלי מקצוע",
      bundles: "חבילות רילוקיישן",
      faq: "שאלות נפוצות",
      city: "מדריך מדיין",
      organization: "ColomBase",
      contact: "תמיכה",
    },
    keywords: [
      "שירותים לישראלים במדיין",
      "בעלי מקצוע מאומתים במדיין",
      "נווד דיגיטלי מדיין",
      "עורך דין הגירה מדיין",
      "ויזת נווד דיגיטלי קולומביה",
      "הנדימן דובר אנגלית מדיין",
      "מורה לספרדית במדיין",
      "קונסיירז' רילוקיישן מדיין",
      "שירותים בעברית בקולומביה",
    ],
  },
  ru: {
    homeTitle: "Проверенные местные специалисты в Медельине для цифровых кочевников и экспатов",
    homeDescription:
      "Сравните 20 проверенных иммиграционных адвокатов, бухгалтеров, мастеров по ремонту, преподавателей испанского, водителей и консьержей по релокации в Медельине. Прозрачные цены в долларах США, бронирование с защитой эскроу, интерфейс на английском, испанском, иврите и русском.",
    homeAnswer:
      "ColomBase — это многоязычный маркетплейс, который соединяет иностранцев, живущих в Медельине или переезжающих туда, с колумбийскими исполнителями услуг с подтверждённой личностью: иммиграционными адвокатами, бухгалтерами, юристами по недвижимости, мастерами по ремонту, преподавателями испанского, присяжными переводчиками, частными водителями, стоматологами и специалистами по уборке. Каждый исполнитель проходит ручную проверку, цены публикуются в долларах США, а платежи хранятся на эскроу до завершения работы.",
    providersTitle: "Проверенные исполнители услуг в Медельине — цены и языки",
    providersDescription:
      "Фильтруйте проверенных исполнителей в Медельине по категории, району (Эль-Побладо, Лаурелес, Энвигадо, Белен, Сабанета, Сентро), языку общения, бюджету и рейтингу. Фиксированные цены в долларах США и защита эскроу.",
    bundlesTitle: "Пакеты релокации в Медельин — виза, жильё и мягкая посадка",
    bundlesDescription:
      "Пакеты релокации в Медельин по фиксированной цене: трансфер из аэропорта, SIM-карта, проверенный поиск квартиры, оформление визы цифрового кочевника и подготовка квартиры для удалённой работы — одна гарантированная цена и защита эскроу.",
    faqTitle: "FAQ ColomBase — проверка, эскроу, цены и визы в Колумбии",
    faqDescription:
      "Ответы о том, как ColomBase проверяет местных исполнителей в Медельине, как работают платежи через эскроу и комиссия 12%, какие языки и районы охвачены и как оформляется виза цифрового кочевника.",
    cityTitle: (city) => `Проверенные местные услуги в городе ${city} для экспатов и цифровых кочевников`,
    cityDescription: (city) =>
      `Проверенные иммиграционные адвокаты, бухгалтеры, мастера, преподаватели, водители и консьержи по релокации в лучших районах для экспатов города ${city} — фиксированные цены в долларах США и защита эскроу.`,
    categoryTitle: (category) => `${category} в Медельине — проверенные исполнители и цены в USD`,
    categoryDescription: (category, count) =>
      `${count} проверенных исполнителей в категории «${category}» в Медельине, Колумбия. Сравнивайте цены, языки, районы и бронируйте с защитой эскроу на ColomBase.`,
    providerTitle: (name, category, city) => `${name} — ${category} в городе ${city}`,
    providerDescription: (name, category, city, price) =>
      `${name} — проверенный исполнитель в категории «${category}» в городе ${city}, Колумбия. Услуги от ${price}, прозрачные цены в долларах США и бронирование с защитой эскроу.`,
    labels: {
      home: "Главная",
      providers: "Исполнители",
      bundles: "Пакеты релокации",
      faq: "Вопросы и ответы",
      city: "Каталог Медельина",
      organization: "ColomBase",
      contact: "Поддержка",
    },
    keywords: [
      "услуги для экспатов в Медельине",
      "проверенные исполнители Медельин",
      "цифровой кочевник Медельин",
      "иммиграционный адвокат Медельин",
      "виза цифрового кочевника Колумбия",
      "русскоязычные услуги в Колумбии",
      "преподаватель испанского Медельин",
      "консьерж по релокации Медельин",
      "мастер по ремонту Медельин",
    ],
  },
};

export function seoCopy(locale: Locale): LocaleSeoCopy {
  return SEO_COPY[locale] ?? SEO_COPY[DEFAULT_LOCALE];
}

export interface PageMetadataOptions {
  locale: Locale;
  /** Path after the locale segment, e.g. "/providers" or "" for the home page. */
  path?: string;
  title: string;
  description: string;
  keywords?: string[];
  ogType?: "website" | "article" | "profile";
  noindex?: boolean;
  absoluteTitle?: boolean;
}

export function pageMetadata({
  locale,
  path = "",
  title,
  description,
  keywords,
  ogType = "website",
  noindex = false,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  const canonical = localePath(locale, path);
  const languages: Record<string, string> = {};
  for (const l of LOCALES) languages[l] = localePath(l, path);
  languages["x-default"] = localePath(DEFAULT_LOCALE, path);

  return {
    ...(absoluteTitle ? { title: { absolute: title } } : { title }),
    description,
    keywords: keywords ?? seoCopy(locale).keywords,
    alternates: { canonical, languages },
    openGraph: {
      type: ogType,
      url: canonical,
      siteName: SITE_NAME,
      locale: OG_LOCALES[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
      title,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE_PATH],
    },
    robots: noindex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
  };
}

/* ------------------------------------------------------------------ */
/* JSON-LD builders                                                    */
/* ------------------------------------------------------------------ */

type Json = Record<string, unknown>;

export function organizationJsonLd(): Json {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: SITE_NAME,
    alternateName: "ColomBase Colombia",
    url: base,
    logo: { "@type": "ImageObject", url: `${base}/icons/icon-512.png`, width: 512, height: 512 },
    image: `${base}${OG_IMAGE_PATH}`,
    description:
      "Multilingual marketplace connecting foreigners in Medellín, Colombia with identity-verified local service providers such as immigration lawyers, accountants, handymen, Spanish tutors and relocation concierges.",
    foundingLocation: { "@type": "Place", name: "Medellín, Antioquia, Colombia" },
    areaServed: [
      { "@type": "City", name: "Medellín" },
    ],
    knowsLanguage: ["en", "es", "he", "ru"],
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "support@colombase.co",
        availableLanguage: ["en", "es", "he", "ru"],
      },
    ],
  };
}

export function websiteJsonLd(locale: Locale): Json {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    // One WebSite entity per locale: the url and inLanguage differ per page,
    // so sharing one @id would give search engines conflicting facts.
    "@id": `${base}/#website-${locale}`,
    name: SITE_NAME,
    url: localePath(locale),
    inLanguage: locale,
    publisher: { "@id": `${base}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${localePath(locale, "/providers")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function faqJsonLd(items: Array<{ q: string; a: string }>, locale: Locale): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function breadcrumbJsonLd(
  locale: Locale,
  crumbs: Array<{ name: string; path: string }>
): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: localePath(locale, crumb.path),
    })),
  };
}

export function itemListJsonLd(
  name: string,
  items: Array<{ name: string; path: string }>
): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.path.startsWith("http") ? item.path : `${siteUrl()}${item.path}`,
    })),
  };
}

export function localBusinessJsonLd(input: {
  locale: Locale;
  provider: ProviderWithJoins;
  services: ServiceRow[];
  reviews: ReviewRow[];
  categoryName: string;
}): Json {
  const { locale, provider, services, reviews, categoryName } = input;
  const url = localePath(locale, `/providers/${provider.slug}`);
  const base = siteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${url}#business`,
    name: provider.display_name,
    description: provider.bio,
    url,
    image: `${base}${OG_IMAGE_PATH}`,
    priceRange: "$$",
    currenciesAccepted: "USD",
    paymentAccepted: "Credit Card, Bank Transfer",
    address: {
      "@type": "PostalAddress",
      addressLocality: provider.city_name,
      addressRegion: "Antioquia",
      addressCountry: "CO",
    },
    areaServed: [
      { "@type": "City", name: provider.city_name },
      { "@type": "Place", name: `${provider.neighborhood_name}, ${provider.city_name}` },
    ],
    knowsLanguage: provider.languages,
    category: categoryName,
    parentOrganization: { "@id": `${base}/#organization` },
    ...(provider.review_count > 0 && provider.rating_avg > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: provider.rating_avg,
            reviewCount: provider.review_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(reviews.length > 0
      ? {
          review: reviews.slice(0, 10).map((review) => ({
            "@type": "Review",
            author: { "@type": "Person", name: review.customer_name ?? "Verified Customer" },
            reviewRating: {
              "@type": "Rating",
              ratingValue: review.rating,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: review.comment,
            datePublished: review.created_at.slice(0, 10),
          })),
        }
      : {}),
    ...(services.length > 0
      ? {
          makesOffer: services.map((service) => ({
            "@type": "Offer",
            name: service.title,
            description: service.description,
            price: (service.price_cents / 100).toFixed(2),
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            itemOffered: {
              "@type": "Service",
              name: service.title,
              description: service.description,
              serviceType: categoryName,
              provider: { "@type": "LocalBusiness", name: provider.display_name, url },
              areaServed: provider.city_name,
            },
          })),
        }
      : {}),
  };
}

export function serviceCatalogJsonLd(input: {
  locale: Locale;
  name: string;
  description: string;
  services: Array<{ name: string; description?: string; priceUsd?: number }>;
}): Json {
  const { locale, name, description, services } = input;
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name,
    description,
    url: localePath(locale, "/bundles"),
    inLanguage: locale,
    provider: { "@id": `${siteUrl()}/#organization` },
    itemListElement: services.map((service) => ({
      "@type": "Offer",
      name: service.name,
      ...(service.description ? { description: service.description } : {}),
      ...(typeof service.priceUsd === "number"
        ? { price: service.priceUsd.toFixed(2), priceCurrency: "USD" }
        : {}),
      availability: "https://schema.org/InStock",
    })),
  };
}
