import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Calendar, Clock, MapPin, Star } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { getCommissionRateBps, getProviderBySlug, searchProviders } from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { isPayPalConfigured } from "@/lib/payments";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { BookingPanel } from "@/components/marketplace/BookingPanel";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatDate, formatUsd } from "@/lib/utils";
import {
  breadcrumbJsonLd,
  localBusinessJsonLd,
  pageMetadata,
  seoCopy,
} from "@/lib/seo";
import { categoryPath, relatedProviderLinks } from "@/lib/internal-links";

export const runtime = "edge";

function localizedCategory(locale: Locale, provider: { category_name_en: string; category_name_es: string; category_name_he: string }) {
  return locale === "he"
    ? provider.category_name_he
    : locale === "es"
      ? provider.category_name_es
      : provider.category_name_en;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const data = await getProviderBySlug(slug);
  if (!data) return {};

  const { provider } = data;
  const copy = seoCopy(safeLocale);
  const categoryName = localizedCategory(safeLocale, provider);

  return pageMetadata({
    locale: safeLocale,
    path: `/providers/${provider.slug}`,
    title: copy.providerTitle(provider.display_name, categoryName, provider.city_name),
    description: copy.providerDescription(
      provider.display_name,
      categoryName,
      provider.city_name,
      formatUsd(provider.starting_price_cents)
    ),
    ogType: "profile",
  });
}

export default async function ProviderProfilePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [data, user, rateBps] = await Promise.all([
    getProviderBySlug(slug),
    getCurrentUser(),
    getCommissionRateBps(),
  ]);

  if (!data || (data.provider.status !== "approved" && user?.role !== "admin" && user?.id !== data.provider.user_id)) {
    notFound();
  }

  const { provider, services, reviews } = data;
  const safeLocale = locale as Locale;
  const relatedProviders = await searchProviders({ category: provider.category_slug });
  const relatedLinks = relatedProviderLinks(safeLocale, relatedProviders, provider.slug, 4);
  const copy = seoCopy(safeLocale);
  const categoryName = localizedCategory(safeLocale, provider);

  const structuredData = [
    localBusinessJsonLd({ locale: safeLocale, provider, services, reviews, categoryName }),
    breadcrumbJsonLd(safeLocale, [
      { name: copy.labels.home, path: "" },
      { name: copy.labels.providers, path: "/providers" },
      { name: categoryName, path: `/categories/${provider.category_slug}` },
      { name: provider.display_name, path: `/providers/${provider.slug}` },
    ]),
  ];

  return (
    <div className="container-page py-10">
      <JsonLd data={structuredData} />

      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-ink-500">
        <Link href={`/${locale}`} className="hover:underline">
          {copy.labels.home}
        </Link>{" "}
        /{" "}
        <Link href={`/${locale}/providers`} className="hover:underline">
          {copy.labels.providers}
        </Link>{" "}
        /{" "}
        <Link href={`/${locale}/categories/${provider.category_slug}`} className="hover:underline">
          {categoryName}
        </Link>{" "}
        / <span className="text-ink-900">{provider.display_name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start gap-4">
              <Avatar name={provider.display_name} size="lg" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
                    {provider.display_name}
                  </h1>
                  {provider.verified_badge === 1 && (
                    <Badge variant="emerald">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified Pro
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-base text-ink-700">{provider.headline}</p>

                <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-terracotta-500" />
                    {provider.neighborhood_name}, {provider.city_name}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-emerald-700" />
                    Responds in ~{provider.response_time_hours}h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-ink-500" />
                    {provider.availability_note}
                  </span>
                  {provider.review_count > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {provider.rating_avg.toFixed(1)} ({provider.review_count} reviews)
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {provider.languages.map((l) => (
                    <Badge key={l} variant="neutral">
                      {l === "he" ? "עברית (Hebrew)" : l === "es" ? "Español" : "English"}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-sand-200 pt-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">About</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-700">
                {provider.bio}
              </p>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-xl font-bold text-ink-900">Transparent Fixed-Price Services</h2>
            <div className="mt-4 divide-y divide-sand-200">
              {services.map((svc) => (
                <div key={svc.id} className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="max-w-lg">
                    <h3 className="font-semibold text-ink-900">{svc.title}</h3>
                    <p className="mt-1 text-sm text-ink-500">{svc.description}</p>
                    <span className="mt-1 inline-block text-xs text-ink-500">
                      Turnaround: {svc.duration_label}
                    </span>
                  </div>
                  <div className="text-end">
                    <div className="text-lg font-bold text-emerald-900">{formatUsd(svc.price_cents)}</div>
                    <div className="text-[11px] text-ink-500">
                      {svc.pricing_type === "fixed" ? "Fixed price" : "Starting quote"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-xl font-bold text-ink-900">
              Verified Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-ink-500">
                Reviews are published exclusively after completed ColomBase bookings.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl bg-sand-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-ink-900">
                        {rev.customer_name ?? "Verified Customer"}
                      </span>
                      <span className="text-xs text-ink-500">{formatDate(rev.created_at, locale)}</span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-amber-600">
                      {"★".repeat(rev.rating)}
                      {"☆".repeat(5 - rev.rating)}
                    </div>
                    <p className="mt-2 text-sm text-ink-700">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {relatedLinks.length > 0 && (
            <Card className="p-6">
              <h2 className="font-display text-xl font-bold text-ink-900">
                {safeLocale === "es"
                  ? `Más prestadores de ${categoryName} en Medellín`
                  : safeLocale === "he"
                    ? `עוד בעלי מקצוע בתחום ${categoryName} במדיין`
                    : `More ${categoryName} providers in Medellín`}
              </h2>
              <ul className="mt-4 space-y-2 text-sm">
                {relatedLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="font-semibold text-terracotta-600 hover:underline">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={categoryPath(safeLocale, provider.category_slug)}
                className="mt-4 inline-block text-sm font-semibold text-emerald-800 hover:underline"
              >
                {copy.labels.providers} → {categoryName}
              </Link>
            </Card>
          )}
        </div>

        <div>
          <BookingPanel
            locale={locale}
            providerId={provider.id}
            providerName={provider.display_name}
            services={services}
            commissionPercent={rateBps / 100}
            isPayPalEnabled={isPayPalConfigured()}
            isLoggedIn={Boolean(user)}
            websiteUrl={provider.website_url}
            whatsappPhone={provider.whatsapp_phone}
          />
        </div>
      </div>
    </div>
  );
}
