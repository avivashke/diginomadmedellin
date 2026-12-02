import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Globe2,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getDictionary, type Locale } from "@/i18n";
import { listBundles, listCategories, searchProviders } from "@/lib/db/queries";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { Badge, Card } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqJsonLd, pageMetadata, seoCopy } from "@/lib/seo";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = seoCopy(locale as Locale);
  return pageMetadata({
    locale: locale as Locale,
    path: "",
    title: copy.homeTitle,
    description: copy.homeDescription,
    absoluteTitle: true,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);

  const [categories, providers, bundles] = await Promise.all([
    listCategories(),
    searchProviders({ sort: "recommended" }),
    listBundles(true),
  ]);

  const featuredProviders = providers.slice(0, 6);
  const copy = seoCopy(safeLocale);
  const homeFaqs = [
    { q: dict.home.faq1Q, a: dict.home.faq1A },
    { q: dict.home.faq2Q, a: dict.home.faq2A },
    { q: dict.home.faq3Q, a: dict.home.faq3A },
    { q: dict.home.faq4Q, a: dict.home.faq4A },
  ];

  return (
    <div>
      <JsonLd data={faqJsonLd(homeFaqs, safeLocale)} />
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-sand-300/70 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900 text-sand-50">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(#FAF7F2_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="container-page relative py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-sand-100 ring-1 ring-white/20">
              <Sparkles className="h-3.5 w-3.5 text-terracotta-100" />
              {dict.hero.badge}
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              {dict.hero.title}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-sand-200 sm:text-lg">
              {dict.hero.subtitle}
            </p>

            <form
              action={`/${safeLocale}/providers`}
              method="GET"
              className="mt-8 flex flex-col gap-2.5 rounded-2xl bg-white p-2 shadow-card sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                <input
                  type="text"
                  name="q"
                  placeholder={dict.hero.searchPlaceholder}
                  className="w-full rounded-xl py-3 pe-4 ps-10 text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-terracotta-600"
              >
                {dict.hero.searchCta}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-sand-200">
              <Link
                href={`/${safeLocale}/bundles`}
                className="inline-flex items-center gap-1.5 font-semibold text-terracotta-100 underline-offset-4 hover:underline"
              >
                {dict.hero.browseBundles} →
              </Link>
              <span>•</span>
              <span>{providers.length} {dict.hero.statProviders}</span>
              <span>•</span>
              <span>{categories.length} {dict.hero.statCategories}</span>
              <span>•</span>
              <span>{dict.hero.statEscrow}</span>
              <span>•</span>
              <span>{dict.hero.statLanguages}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Answer-first summary (AEO/GEO) */}
      <section className="border-b border-sand-300/70 bg-white">
        <div className="container-page grid gap-8 py-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="font-display text-xl font-bold text-ink-900 sm:text-2xl">
              {copy.labels.organization} — {copy.providersTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-700 sm:text-base">{copy.homeAnswer}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-sand-300/80 bg-sand-50 p-5 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-500">Providers</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-emerald-900">{providers.length}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-500">Categories</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-emerald-900">{categories.length}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-500">Platform fee</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-emerald-900">12%</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-500">Payout release</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-emerald-900">14 days</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {dict.home.categoriesTitle}
            </h2>
            <p className="mt-1.5 text-sm text-ink-500">{dict.home.categoriesSubtitle}</p>
          </div>
          <Link
            href={`/${safeLocale}/providers`}
            className="text-sm font-semibold text-terracotta-600 hover:text-terracotta-700"
          >
            {dict.home.viewAll} →
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => {
            const name =
              safeLocale === "he" ? cat.name_he : safeLocale === "es" ? cat.name_es : cat.name_en;
            return (
              <Link
                key={cat.id}
                href={`/${safeLocale}/categories/${cat.slug}`}
                className="group rounded-2xl border border-sand-300/80 bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-terracotta-500/40 hover:shadow-card"
              >
                <div className="font-semibold text-ink-900 group-hover:text-terracotta-600">
                  {name}
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-ink-500">{cat.description_en}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Providers */}
      <section className="container-page pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              Top Verified Pros in Medellín
            </h2>
            <p className="mt-1.5 text-sm text-ink-500">
              Identity-checked, reviewed by foreigners, transparent upfront USD rates.
            </p>
          </div>
          <Link
            href={`/${safeLocale}/providers`}
            className="text-sm font-semibold text-emerald-800 hover:underline"
          >
            {dict.home.viewAll} →
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredProviders.map((provider) => (
            <ProviderCard key={provider.id} provider={provider} locale={safeLocale} dict={dict} />
          ))}
        </div>
      </section>

      {/* Relocation Bundles */}
      <section className="border-y border-sand-300/70 bg-sand-50 py-16">
        <div className="container-page">
          <div className="max-w-2xl">
            <Badge variant="terracotta">Concierge Packages</Badge>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {dict.home.bundlesTitle}
            </h2>
            <p className="mt-2 text-sm text-ink-500">{dict.home.bundlesSubtitle}</p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {bundles.map((bundle) => {
              const title =
                safeLocale === "he"
                  ? bundle.title_he
                  : safeLocale === "es"
                    ? bundle.title_es
                    : bundle.title_en;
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
                      <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
                      <span className="rounded-xl bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-900">
                        {formatUsd(bundle.price_cents)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-ink-500">{desc}</p>
                    <ul className="mt-4 space-y-2 text-sm text-ink-700">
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
                  <Link
                    href={`/${safeLocale}/bundles`}
                    className="mt-6 block rounded-xl bg-terracotta-500 py-2.5 text-center text-sm font-semibold text-white hover:bg-terracotta-600"
                  >
                    {dict.hero.browseBundles}
                  </Link>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container-page py-16">
        <h2 className="text-center font-display text-2xl font-bold text-ink-900 sm:text-3xl">
          {dict.home.howTitle}
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { t: dict.home.step1Title, d: dict.home.step1Desc },
            { t: dict.home.step2Title, d: dict.home.step2Desc },
            { t: dict.home.step3Title, d: dict.home.step3Desc },
          ].map((s) => (
            <Card key={s.t} className="p-6">
              <h3 className="font-display text-lg font-bold text-emerald-900">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{s.d}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="container-page pb-16">
        <div className="rounded-3xl bg-emerald-900 p-8 text-sand-50 sm:p-12">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {dict.home.trustTitle}
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BadgeCheck, t: dict.home.trust1Title, d: dict.home.trust1Desc },
              { icon: ShieldCheck, t: dict.home.trust2Title, d: dict.home.trust2Desc },
              { icon: Lock, t: dict.home.trust3Title, d: dict.home.trust3Desc },
              { icon: Globe2, t: dict.home.trust4Title, d: dict.home.trust4Desc },
            ].map((item) => (
              <div key={item.t} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                <item.icon className="h-6 w-6 text-terracotta-100" />
                <h3 className="mt-3 font-semibold text-white">{item.t}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-sand-200">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page pb-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
            {dict.home.faqTitle}
          </h2>
          <Link
            href={`/${safeLocale}/faq`}
            className="text-sm font-semibold text-terracotta-600 hover:text-terracotta-700"
          >
            {copy.labels.faq} →
          </Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {homeFaqs.map((faq) => (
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
