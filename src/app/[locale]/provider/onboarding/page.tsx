import { requireRole } from "@/lib/auth/session";
import { listCategories, listNeighborhoods } from "@/lib/db/queries";
import { OnboardingWizard } from "@/components/provider/OnboardingWizard";

export const runtime = "edge";

export default async function ProviderOnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireRole(["provider", "admin"], locale);
  const [categories, neighborhoods] = await Promise.all([
    listCategories(),
    listNeighborhoods("medellin"),
  ]);

  return (
    <div className="container-page max-w-2xl py-10">
      <h1 className="font-display text-3xl font-bold text-ink-900">Provider Verification & Onboarding</h1>
      <p className="mt-1 text-sm text-ink-500">
        Complete your profile and upload your ID/license. Your profile goes live as soon as our Medellín team approves it.
      </p>
      <div className="mt-6">
        <OnboardingWizard
          locale={locale}
          categories={categories}
          neighborhoods={neighborhoods}
          defaultName={user.full_name}
        />
      </div>
    </div>
  );
}
