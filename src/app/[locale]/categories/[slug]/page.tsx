import { notFound } from "next/navigation";
import Link from "next/link";
import { getDictionary, type Locale } from "@/i18n";
import { listCategories, searchProviders } from "@/lib/db/queries";
import { ProviderCard } from "@/components/marketplace/ProviderCard";

export const runtime = "edge";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const safeLocale = locale as Locale;
  const dict = getDictionary(safeLocale);

  const [categories, providers] = await Promise.all([
    listCategories(),
    searchProviders({ category: slug }),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const title =
    safeLocale === "he"
      ? category.name_he
      : safeLocale === "es"
        ? category.name_es
        : category.name_en;

  return (
    <div className="container-page py-10">
      <div className="mb-3 text-xs text-ink-500">
        <Link href={`/${safeLocale}`} className="hover:underline">Home</Link> /{" "}
        <Link href={`/${safeLocale}/providers`} className="hover:underline">Providers</Link> / {title}
      </div>

      <h1 className="font-display text-3xl font-bold text-ink-900">{title} in Medellín</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-500">{category.description_en}</p>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => (
          <ProviderCard key={p.id} provider={p} locale={safeLocale} dict={dict} />
        ))}
      </div>
    </div>
  );
}
