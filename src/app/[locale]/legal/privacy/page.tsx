import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui/primitives";
import type { Locale } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale: locale as Locale,
    path: "/legal/privacy",
    title: "Privacy Policy",
    description:
      "How ColomBase handles personal data under Colombia's Ley 1581 (Habeas Data) and GDPR principles: what we store, data export and deletion, and platform security.",
  });
}

export default function PrivacyPage() {
  return (
    <div className="container-page max-w-3xl py-12">
      <Badge variant="amber">DRAFT — Pending Colombian Ley 1581 (Habeas Data) Review</Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900">Privacy Policy</h1>
      <Card className="mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <p>
          <strong>Important Notice:</strong> This Privacy Policy is an MVP draft prepared for review under Colombia&apos;s Ley 1581 de 2012 (Habeas Data) and GDPR principles.
        </p>
        <h2 className="font-semibold text-ink-900">1. Data We Collect</h2>
        <p>
          We store account profile details (name, email, preferred language), booking and message threads, and—for providers—identity and license verification documents in Cloudflare D1.
        </p>
        <h2 className="font-semibold text-ink-900">2. Your Rights: Export & Deletion</h2>
        <p>
          At any time from Account Settings, you can download a complete JSON export of your personal data or permanently anonymize and delete your account.
        </p>
        <h2 className="font-semibold text-ink-900">3. Security</h2>
        <p>
          Passwords are hashed using PBKDF2-SHA256 (100,000 iterations), sessions use signed HTTP-only cookies, and no payment card numbers are stored on our servers.
        </p>
      </Card>
    </div>
  );
}
