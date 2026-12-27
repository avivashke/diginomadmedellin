import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDictionary, type Locale } from "@/i18n";
import { listCategories, listCities, listNeighborhoods, searchProviders } from "@/lib/db/queries";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { Badge, Card } from "@/components/ui/primitives";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd, pageMetadata, seoCopy } from "@/lib/seo";
import { allCategoryLinks, bundlesPath, faqPath } from "@/lib/internal-links";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const copy = seoCopy(safeLocale);
  const city = (await listCities()).find((c) => c.slug === slug);
  if (!city) return {};

  return pageMetadata({
    locale: safeLocale,
    path: `/cities/${city.slug}`,
    title: copy.cityTitle(city.name),
    description: copy.cityDescription(city.name),
  });
}

export default async function CityLandingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);
  const copy = seoCopy(safeLocale);

  const [cities, categories, neighborhoods, providers] = await Promise.all([
    listCities(),
    listCategories(),
    listNeighborhoods(slug),
    searchProviders({ city: slug }),
  ]);

  const city = cities.find((c) => c.slug === slug);
  if (!city) notFound();

  const isComingSoon = city.active !== 1 || providers.length === 0;
  const languages = Array.from(new Set(providers.flatMap((p) => p.languages)));
  // One crumb list drives both the JSON-LD and the visible breadcrumb.
  const crumbs = [
    { name: copy.labels.home, path: "" },
    { name: copy.labels.providers, path: "/providers" },
    { name: city.name, path: `/cities/${city.slug}` },
  ];

  return (
    <div className="container-page py-10">
      <JsonLd
        data={[
          breadcrumbJsonLd(safeLocale, crumbs),
          itemListJsonLd(
            copy.cityTitle(city.name),
            providers.map((p) => ({
              name: `${p.display_name} — ${p.category_name_en}`,
              path: `/${safeLocale}/providers/${p.slug}`,
            }))
          ),
        ]}
      />

      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-500">
        <Link href={`/${safeLocale}`} className="hover:underline">
          {crumbs[0].name}
        </Link>{" "}
        /{" "}
        <Link href={`/${safeLocale}/providers`} className="hover:underline">
          {crumbs[1].name}
        </Link>{" "}
        / {city.name}
      </nav>

      <Badge variant="emerald">
        {city.country} · {copy.labels.city}
      </Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">
        {copy.cityTitle(city.name)}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-500">{copy.cityDescription(city.name)}</p>

      {isComingSoon ? (
        <Card className="mt-8 max-w-3xl p-6">
          <h2 className="font-display text-xl font-bold text-ink-900">
            {dict.city.comingSoonTitle.replace("{city}", city.name)}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">
            {dict.city.comingSoonBody.replace("{city}", city.name)}
          </p>
          <Link
            href={`/${safeLocale}/cities/medellin`}
            className="mt-5 inline-block rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
          >
            {dict.city.comingSoonCta} →
          </Link>
        </Card>
      ) : (
      <>
      <div className="mt-5 grid gap-4 rounded-2xl border border-sand-300/80 bg-sand-50 p-5 text-sm text-ink-700 sm:grid-cols-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-ink-500">{dict.city.providersLabel}</div>
          <div className="font-display text-2xl font-bold text-emerald-900">{providers.length}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-ink-500">{dict.city.neighborhoodsLabel}</div>
          <div className="font-display text-2xl font-bold text-emerald-900">{neighborhoods.length}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-ink-500">{dict.city.languagesLabel}</div>
          <div className="font-display text-2xl font-bold text-emerald-900">
            {languages.map((l) => l.toUpperCase()).join(" · ") || "EN · ES"}
          </div>
        </div>
      </div>

      <section className="mt-8 max-w-3xl">
        <h2 className="font-display text-xl font-bold text-ink-900">
          {dict.city.bookHeading.replace("{city}", city.name)}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-700">
          {dict.city.bookBody
            .replace("{providers}", String(providers.length))
            .replace("{neighborhoods}", String(neighborhoods.length))
            .replace("{city}", city.name)}
        </p>
      </section>

      {categories.length > 0 && (
        <section className="mt-8" aria-labelledby="city-services-heading">
          <h2 id="city-services-heading" className="font-display text-xl font-bold text-ink-900">
            {dict.city.popularHeading.replace("{city}", city.name)}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {allCategoryLinks(safeLocale, categories).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full border border-sand-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink-700 hover:border-terracotta-500 hover:text-terracotta-600"
              >
                {link.name}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
            <Link href={bundlesPath(safeLocale)} className="text-terracotta-600 hover:underline">
              {dict.nav.bundles}
            </Link>
            <Link href={faqPath(safeLocale)} className="text-emerald-800 hover:underline">
              {copy.labels.faq}
            </Link>
          </div>
        </section>
      )}

      {neighborhoods.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {neighborhoods.map((nb) => (
            <Link
              key={nb.id}
              href={`/${safeLocale}/providers?neighborhood=${nb.slug}`}
              className="rounded-full border border-sand-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink-700 hover:border-terracotta-500 hover:text-terracotta-600"
            >
              {nb.name}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => (
          <ProviderCard key={p.id} provider={p} locale={safeLocale} dict={dict} />
        ))}
      </div>
      </>
      )}

      <Card className="mt-12 p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">{dict.city.expandingTitle}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {cities.map((c) => (
            <Badge key={c.id} variant={c.active ? "emerald" : "neutral"}>
              {c.name} ({c.active ? dict.city.liveLabel : dict.city.soonLabel})
            </Badge>
          ))}
        </div>
      </Card>
    </div>
  );
}
