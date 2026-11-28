import Link from "next/link";
import { getDictionary, type Locale } from "@/i18n";
import { listCities, listNeighborhoods, searchProviders } from "@/lib/db/queries";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { Badge, Card } from "@/components/ui/primitives";

export const runtime = "edge";

export default async function CityLandingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);

  const [cities, neighborhoods, providers] = await Promise.all([
    listCities(),
    listNeighborhoods(slug),
    searchProviders({ city: slug }),
  ]);

  const city = cities.find((c) => c.slug === slug) ?? cities[0];

  return (
    <div className="container-page py-10">
      <Badge variant="emerald">{city.country} · City Directory</Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">
        Verified Local Services in {city.name}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-500">
        Browse vetted immigration lawyers, accountants, handymen, tutors, and relocation concierges across {city.name}&apos;s top expat neighborhoods.
      </p>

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

      <Card className="mt-12 p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Expanding Across Colombia</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {cities.map((c) => (
            <Badge key={c.id} variant={c.active ? "emerald" : "neutral"}>
              {c.name} {c.active ? "(Live)" : "(Coming Soon)"}
            </Badge>
          ))}
        </div>
      </Card>
    </div>
  );
}
