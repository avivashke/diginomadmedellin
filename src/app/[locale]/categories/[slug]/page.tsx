import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDictionary, type Locale } from "@/i18n";
import { listCategories, searchProviders } from "@/lib/db/queries";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { Card } from "@/components/ui/primitives";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd, pageMetadata, seoCopy } from "@/lib/seo";
import { categoryFaqs, categoryHeading, categoryIntro } from "@/content/service-faq";
import { bundlesPath, cityPath, faqPath } from "@/lib/internal-links";

export const runtime = "edge";

function categoryName(locale: Locale, category: { name_en: string; name_es: string; name_he: string }) {
  return locale === "he" ? category.name_he : locale === "es" ? category.name_es : category.name_en;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const copy = seoCopy(safeLocale);
  const [categories, providers] = await Promise.all([listCategories(), searchProviders({ category: slug })]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) return {};

  const title = categoryName(safeLocale, category);

  return pageMetadata({
    locale: safeLocale,
    path: `/categories/${slug}`,
    title: copy.categoryTitle(title),
    description: copy.categoryDescription(title, providers.length),
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);
  const copy = seoCopy(safeLocale);

  const [categories, providers] = await Promise.all([
    listCategories(),
    searchProviders({ category: slug }),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const title = categoryName(safeLocale, category);
  const otherCategories = categories.filter((c) => c.slug !== slug).slice(0, 6);
  const heading = categoryHeading(safeLocale, title);
  const intro = categoryIntro(safeLocale, title, providers.length);
  const faqs = categoryFaqs(safeLocale, slug, title, providers.length);
  const faqTitle = safeLocale === "es" ? "Preguntas frecuentes" : safeLocale === "he" ? "שאלות נפוצות" : "Frequently asked questions";

  return (
    <div className="container-page py-10">
      <JsonLd
        data={[
          breadcrumbJsonLd(safeLocale, [
            { name: copy.labels.home, path: "" },
            { name: copy.labels.providers, path: "/providers" },
            { name: title, path: `/categories/${slug}` },
          ]),
          itemListJsonLd(
            copy.categoryTitle(title),
            providers.map((p) => ({
              name: `${p.display_name} — ${p.neighborhood_name}`,
              path: `/${safeLocale}/providers/${p.slug}`,
            }))
          ),
          faqJsonLd(faqs, safeLocale),
        ]}
      />

      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-500">
        <Link href={`/${safeLocale}`} className="hover:underline">
          {copy.labels.home}
        </Link>{" "}
        /{" "}
        <Link href={`/${safeLocale}/providers`} className="hover:underline">
          {copy.labels.providers}
        </Link>{" "}
        / {title}
      </nav>

      <h1 className="font-display text-3xl font-bold text-ink-900">
        {heading}
      </h1>
      {safeLocale === "en" && (
        <p className="mt-2 max-w-2xl text-sm text-ink-500">{category.description_en}</p>
      )}
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-700">{intro}</p>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => (
          <ProviderCard key={p.id} provider={p} locale={safeLocale} dict={dict} />
        ))}
      </div>

      {otherCategories.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-lg font-bold text-ink-900">
            {safeLocale === "es"
              ? "Servicios relacionados en Medellín"
              : safeLocale === "he"
                ? "שירותים קשורים במדיין"
                : "Related services in Medellín"}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {otherCategories.map((other) => (
              <Link
                key={other.id}
                href={`/${safeLocale}/categories/${other.slug}`}
                className="rounded-full border border-sand-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink-700 hover:border-terracotta-500 hover:text-terracotta-600"
              >
                {categoryName(safeLocale, other)}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <Link href={cityPath(safeLocale, "medellin")} className="text-emerald-800 hover:underline">
              {copy.labels.city}
            </Link>
            <Link href={bundlesPath(safeLocale)} className="text-terracotta-600 hover:underline">
              {dict.nav.bundles}
            </Link>
            <Link href={faqPath(safeLocale)} className="text-emerald-800 hover:underline">
              {copy.labels.faq}
            </Link>
          </div>
        </div>
      )}

      <section className="mt-12" aria-labelledby="category-faq-heading">
        <h2 id="category-faq-heading" className="font-display text-2xl font-bold text-ink-900">
          {faqTitle}
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {faqs.map((faq) => (
            <Card key={faq.q} className="p-5">
              <h3 className="font-semibold text-ink-900">{faq.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{faq.a}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
