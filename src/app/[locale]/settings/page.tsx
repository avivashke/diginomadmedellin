import { requireUser } from "@/lib/auth/session";
import { SettingsForm } from "@/components/account/SettingsForm";

export const runtime = "edge";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireUser(locale);

  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="font-display text-3xl font-bold text-ink-900">Account Settings</h1>
      <p className="mt-1 text-sm text-ink-500">
        Role: <strong className="uppercase">{user.role}</strong> · Email verified:{" "}
        {user.email_verified ? "Yes" : "Pending"}
      </p>
      <div className="mt-6">
        <SettingsForm
          locale={locale}
          initial={{
            fullName: user.full_name,
            email: user.email,
            preferredLanguage: user.preferred_language,
            phone: user.phone ?? "",
            role: user.role,
          }}
        />
      </div>
    </div>
  );
}
