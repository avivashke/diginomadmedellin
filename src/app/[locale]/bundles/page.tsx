import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { getDictionary, type Locale } from "@/i18n";
import { listBundles } from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { Badge, Card } from "@/components/ui/primitives";
import { BundleBookButton } from "@/components/marketplace/BundleBookButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatUsd } from "@/lib/utils";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, seoCopy, serviceCatalogJsonLd } from "@/lib/seo";
import { bundleFaqs } from "@/content/service-faq";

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
    path: "/bundles",
    title: copy.bundlesTitle,
    description: copy.bundlesDescription,
  });
}

export default async function BundlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);

  const [bundles, user] = await Promise.all([listBundles(true), getCurrentUser()]);
  const copy = seoCopy(safeLocale);
  const faqs = bundleFaqs(safeLocale);
  const faqTitle = safeLocale === "es" ? "Preguntas frecuentes" : safeLocale === "he" ? "שאלות נפוצות" : "Frequently asked questions";
  // One crumb list drives both the JSON-LD and the visible breadcrumb.
  const crumbs = [
    { name: copy.labels.home, path: "" },
    { name: copy.labels.bundles, path: "/bundles" },
  ];

  return (
    <div className="container-page py-12">
      <JsonLd
        data={[
          breadcrumbJsonLd(safeLocale, crumbs),
          serviceCatalogJsonLd({
            locale: safeLocale,
            name: copy.bundlesTitle,
            description: copy.bundlesDescription,
            services: bundles.map((bundle) => ({
              name:
                safeLocale === "he"
                  ? bundle.title_he
                  : safeLocale === "es"
                    ? bundle.title_es
                    : bundle.title_en,
              description:
                safeLocale === "he"
                  ? bundle.description_he
                  : safeLocale === "es"
                    ? bundle.description_es
                    : bundle.description_en,
              priceUsd: bundle.price_cents / 100,
            })),
          }),
          faqJsonLd(faqs, safeLocale),
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-500">
        <Link href={`/${safeLocale}`} className="hover:underline">
          {crumbs[0].name}
        </Link>{" "}
        / {crumbs[1].name}
      </nav>

      <div className="max-w-2xl">
        <Badge variant="terracotta">Fixed-Price Relocation Concierge</Badge>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">
          {dict.home.bundlesTitle}
        </h1>
        <p className="mt-2 text-sm text-ink-500">{dict.home.bundlesSubtitle}</p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {bundles.map((bundle) => {
          const title =
            safeLocale === "he" ? bundle.title_he : safeLocale === "es" ? bundle.title_es : bundle.title_en;
          const desc =
            safeLocale === "he"
              ? bundle.description_he
              : safeLocale === "es"
                ? bundle.description_es
                : bundle.description_en;
          return (
            <Card key={bundle.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
                  <span className="rounded-xl bg-emerald-100 px-3 py-1 text-base font-bold text-emerald-900">
                    {formatUsd(bundle.price_cents)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-600">{desc}</p>
                <ul className="mt-5 space-y-2.5 text-sm text-ink-700">
                  {bundle.items.map((item) => (
                    <li key={item.id} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        {safeLocale === "he"
                          ? item.label_he
                          : safeLocale === "es"
                            ? item.label_es
                            : item.label_en}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <BundleBookButton
                  locale={safeLocale}
                  bundleId={bundle.id}
                  priceCents={bundle.price_cents}
                  isLoggedIn={Boolean(user)}
                />
                <p className="mt-2 flex items-center justify-center gap-1 text-[11px] text-ink-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                  100% Escrow Protected · Managed by ColomBase Medellín
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      <section className="mt-12" aria-labelledby="bundles-faq-heading">
        <h2 id="bundles-faq-heading" className="font-display text-2xl font-bold text-ink-900">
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
