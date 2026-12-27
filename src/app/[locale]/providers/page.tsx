import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary, type Locale } from "@/i18n";
import { categoryName } from "@/i18n/pick";
import { listCategories, listNeighborhoods, searchProviders } from "@/lib/db/queries";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { Card } from "@/components/ui/primitives";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd, pageMetadata, seoCopy } from "@/lib/seo";

export const runtime = "edge";

const FILTER_KEYS = ["q", "category", "neighborhood", "language", "maxPrice", "minRating", "sort"];

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const safeLocale = locale as Locale;
  const copy = seoCopy(safeLocale);
  const filtered = FILTER_KEYS.some((key) => typeof sp[key] === "string" && sp[key]);

  return pageMetadata({
    locale: safeLocale,
    path: "/providers",
    title: copy.providersTitle,
    description: copy.providersDescription,
    noindex: filtered,
  });
}

export default async function ProvidersSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);

  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const neighborhood = typeof sp.neighborhood === "string" ? sp.neighborhood : "";
  const language = typeof sp.language === "string" ? sp.language : "";
  const maxPrice = typeof sp.maxPrice === "string" && sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const minRating = typeof sp.minRating === "string" && sp.minRating ? Number(sp.minRating) : undefined;
  const sort =
    sp.sort === "rating" || sp.sort === "price_asc" || sp.sort === "response"
      ? sp.sort
      : "recommended";

  const [categories, neighborhoods, providers] = await Promise.all([
    listCategories(),
    listNeighborhoods("medellin"),
    searchProviders({
      q: q || undefined,
      category: category || undefined,
      neighborhood: neighborhood || undefined,
      language: language || undefined,
      maxPriceUsd: maxPrice,
      minRating,
      sort,
    }),
  ]);

  const copy = seoCopy(safeLocale);

  return (
    <div className="container-page py-10">
      <JsonLd
        data={[
          breadcrumbJsonLd(safeLocale, [
            { name: copy.labels.home, path: "" },
            { name: copy.labels.providers, path: "/providers" },
          ]),
          itemListJsonLd(
            copy.providersTitle,
            providers.slice(0, 25).map((p) => ({
              name: `${p.display_name} — ${p.category_name_en} in ${p.city_name}`,
              path: `/${safeLocale}/providers/${p.slug}`,
            }))
          ),
        ]}
      />
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-ink-900">{dict.search.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{dict.search.subtitle}</p>
      </div>

      <Card className="mb-8 p-5">
        <form method="GET" action={`/${safeLocale}/providers`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder={dict.search.query}
            className="rounded-xl border border-sand-300 px-3 py-2 text-sm lg:col-span-2"
          />

          <select
            name="category"
            defaultValue={category}
            className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{dict.search.category}: {dict.search.all}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {categoryName(safeLocale, c)}
              </option>
            ))}
          </select>

          <select
            name="neighborhood"
            defaultValue={neighborhood}
            className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{dict.search.neighborhood}: {dict.search.all}</option>
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.slug}>
                {n.name}
              </option>
            ))}
          </select>

          <select
            name="language"
            defaultValue={language}
            className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{dict.search.language}: {dict.search.all}</option>
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="he">עברית (Hebrew)</option>
            <option value="ru">Русский (Russian)</option>
          </select>

          <input
            type="number"
            name="maxPrice"
            min={10}
            defaultValue={maxPrice ?? ""}
            placeholder={dict.search.maxPrice}
            className="rounded-xl border border-sand-300 px-3 py-2 text-sm"
          />

          <select
            name="minRating"
            defaultValue={minRating ? String(minRating) : ""}
            className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{dict.search.minRating}: {dict.search.all}</option>
            <option value="4.5">4.5+ ★</option>
            <option value="4.8">4.8+ ★</option>
            <option value="4.9">4.9+ ★</option>
          </select>

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-7">
            <select
              name="sort"
              defaultValue={sort}
              className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-sm"
            >
              <option value="recommended">{dict.search.sort}: {dict.search.sortRecommended}</option>
              <option value="rating">{dict.search.sortRating}</option>
              <option value="price_asc">{dict.search.sortPriceAsc}</option>
              <option value="response">{dict.search.sortResponse}</option>
            </select>

            <button
              type="submit"
              className="rounded-xl bg-terracotta-500 px-5 py-2 text-sm font-semibold text-white hover:bg-terracotta-600"
            >
              {dict.search.apply}
            </button>

            <Link
              href={`/${safeLocale}/providers`}
              className="rounded-xl border border-sand-300 px-4 py-2 text-sm text-ink-700 hover:bg-sand-100"
            >
              {dict.search.reset}
            </Link>

            <span className="ms-auto text-xs font-medium text-ink-500">
              {providers.length} verified pros
            </span>
          </div>
        </form>
      </Card>

      {providers.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-ink-700">{dict.search.noResults}</p>
          <Link
            href={`/${safeLocale}/providers`}
            className="mt-4 inline-block rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white"
          >
            {dict.search.reset}
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {providers.map((provider) => (
            <ProviderCard key={provider.id} provider={provider} locale={safeLocale} dict={dict} />
          ))}
        </div>
      )}
    </div>
  );
}
