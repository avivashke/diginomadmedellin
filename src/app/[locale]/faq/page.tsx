import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getDictionary, type Locale } from "@/i18n";
import { faqItems } from "@/content/faq";
import { JsonLd } from "@/components/seo/JsonLd";
import { Card } from "@/components/ui/primitives";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, seoCopy } from "@/lib/seo";
import { listCategories } from "@/lib/db/queries";
import { allCategoryLinks, bundlesPath, cityPath } from "@/lib/internal-links";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale = locale as Locale;
  const copy = seoCopy(safeLocale);
  return pageMetadata({
    locale: safeLocale,
    path: "/faq",
    title: copy.faqTitle,
    description: copy.faqDescription,
  });
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);
  const copy = seoCopy(safeLocale);
  const items = faqItems(safeLocale);
  const categories = await listCategories();

  return (
    <div className="container-page max-w-3xl py-12">
      <JsonLd
        data={[
          faqJsonLd(items, safeLocale),
          breadcrumbJsonLd(safeLocale, [
            { name: copy.labels.home, path: "" },
            { name: copy.labels.faq, path: "/faq" },
          ]),
        ]}
      />

      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-500">
        <Link href={`/${safeLocale}`} className="hover:underline">
          {copy.labels.home}
        </Link>{" "}
        / {copy.labels.faq}
      </nav>

      <h1 className="font-display text-3xl font-bold text-ink-900 sm:text-4xl">{copy.faqTitle}</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-700">{copy.faqDescription}</p>

      <div className="mt-8 space-y-3">
        {items.map((item) => (
          <Card key={item.q} className="overflow-hidden">
            <details className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink-900">
                <h2 className="text-base font-semibold">{item.q}</h2>
                <ChevronDown className="h-4 w-4 shrink-0 text-ink-500 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-700">{item.a}</p>
            </details>
          </Card>
        ))}
      </div>

      <Card className="mt-10 p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">{copy.labels.providers}</h2>
        <p className="mt-2 text-sm text-ink-700">{copy.homeAnswer}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/${safeLocale}/providers`}
            className="rounded-xl bg-terracotta-500 px-4 py-2 text-sm font-semibold text-white hover:bg-terracotta-600"
          >
            {dict.nav.providers}
          </Link>
          <Link
            href={`/${safeLocale}/bundles`}
            className="rounded-xl border border-sand-300 px-4 py-2 text-sm font-semibold text-ink-700 hover:bg-sand-100"
          >
            {dict.nav.bundles}
          </Link>
        </div>
      </Card>

      {categories.length > 0 && (
        <section className="mt-8" aria-labelledby="faq-categories-heading">
          <h2 id="faq-categories-heading" className="font-display text-lg font-bold text-ink-900">
            {safeLocale === "es"
              ? "Explora servicios en Medellín"
              : safeLocale === "he"
                ? "שירותים במדיין"
                : "Browse services in Medellín"}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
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
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <Link href={cityPath(safeLocale, "medellin")} className="text-emerald-800 hover:underline">
              {copy.labels.city}
            </Link>
            <Link href={bundlesPath(safeLocale)} className="text-terracotta-600 hover:underline">
              {dict.nav.bundles}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
