import Link from "next/link";
import { BadgeCheck, Clock, MapPin, Star } from "lucide-react";
import type { ProviderWithJoins } from "@/lib/db/types";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";

const LANG_LABEL: Record<string, string> = {
  en: "EN",
  es: "ES",
  he: "עב",
};

export function ProviderCard({
  provider,
  locale,
  dict,
}: {
  provider: ProviderWithJoins;
  locale: Locale;
  dict: Dictionary;
}) {
  const categoryName =
    locale === "he"
      ? provider.category_name_he
      : locale === "es"
        ? provider.category_name_es
        : provider.category_name_en;

  return (
    <Card className="flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:shadow-card">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar name={provider.display_name} />
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-semibold text-ink-900">{provider.display_name}</h3>
                {provider.verified_badge === 1 && (
                  <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-label={dict.search.verified} />
                )}
              </div>
              <p className="text-xs text-ink-500">{categoryName}</p>
            </div>
          </div>
          {provider.review_count > 0 ? (
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{provider.rating_avg.toFixed(1)}</span>
              <span className="font-normal text-ink-500">({provider.review_count})</span>
            </div>
          ) : (
            <Badge variant="emerald">{dict.search.verified}</Badge>
          )}
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-ink-700">{provider.headline}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-terracotta-500" />
            {provider.neighborhood_name}, {provider.city_name}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-emerald-700" />
            {dict.search.responseTime} ~{provider.response_time_hours}h
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {provider.languages.map((lang) => (
            <Badge key={lang} variant="neutral">
              {LANG_LABEL[lang] ?? lang.toUpperCase()}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-sand-200 pt-4">
        <div>
          <span className="text-xs text-ink-500">{dict.search.from}</span>
          <div className="text-base font-bold text-emerald-900">
            {formatUsd(provider.starting_price_cents)}
          </div>
        </div>
        <Link
          href={`/${locale}/providers/${provider.slug}`}
          className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
        >
          {dict.search.viewProfile}
        </Link>
      </div>
    </Card>
  );
}
