import type { Metadata } from "next";
import Link from "next/link";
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
    path: "/legal/terms",
    title: locale === "he" ? "תנאי שימוש וביטול עסקה" : "Terms of Service",
    description:
      "ColomBase Terms of Service, escrow payments, Israeli Consumer Protection Law §§14ג–14ט rights, and Communications Law §30א notice.",
  });
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isHe = locale === "he";

  return (
    <div className="container-page max-w-3xl py-12" dir={isHe ? "rtl" : "ltr"}>
      <Badge variant="emerald">
        {isHe ? "עודכן: 04.12.2026 · תואם חוק הגנת הצרכן" : "Updated 04.12.2026 · Terms & Consumer Protection"}
      </Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900">
        {isHe ? "תנאי שימוש, תשלום וזכות ביטול" : "Terms of Service & Consumer Rights"}
      </h1>
      <Card className="mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <p>
          <strong>{isHe ? "מפעיל הפלטפורמה:" : "Operator:"}</strong> אביב אשכנזי (Aviv Ashkenazi) ·{" "}
          <a href="mailto:avivashke95@gmail.com" className="text-terracotta-600 underline">
            avivashke95@gmail.com
          </a>
        </p>
        <h2 className="font-semibold text-ink-900">
          {isHe ? "1. תפקיד הזירה ואימות ספקים" : "1. Marketplace Role & Verification"}
        </h2>
        <p>
          {isHe
            ? "ColomBase מקשרת בין מבקרים ונוודים ב-Medellín לבין נותני שירות עצמאיים. נותני השירות אינם עובדי הפלטפורמה. תג האימות משקף בדיקת תעודה ורישיון שהוצגו בעת ההצטרפות."
            : "ColomBase connects visitors with independent local service providers in Medellín. Providers are independent contractors; verification reflects identity and license review at onboarding."}
        </p>
        <h2 className="font-semibold text-ink-900">
          {isHe ? "2. מחירים, מע\"מ ותשלום בנאמנות (Escrow)" : "2. Pricing, VAT & Escrow Payments"}
        </h2>
        <p>
          {isHe
            ? "התשלום מוחזק בנאמנות עד לאישור השלמת השירות (או שחרור אוטומטי כעבור 14 ימים ללא מחלוקת), בניכוי עמלת פלטפורמה של 12%. לצרכנים מישראל יוצג הסכום הסופי כולל חיוב בש\"ח ורכיב מע\"מ ככל שחל לפני אישור החיוב."
            : "Booking funds are held in escrow until completion or 14 days without dispute (12% platform fee). Applicable currency equivalents and VAT/taxes are shown prior to payment confirmation."}
        </p>
        <h2 className="font-semibold text-ink-900">
          {isHe ? "3. ביטול עסקה מרחוק (סעיפים 14ג–14ה, 14ג1 ו-14ט)" : "3. Israeli Consumer Protection Law Cancellation Rights (§§14ג–14ט)"}
        </h2>
        <p>
          {isHe
            ? "צרכנים בישראל רשאים לבטל עסקת מכר מרחוק תוך 14 ימים ממועד ההתקשרות או קבלת פירוט העסקה (ועד 4 חודשים לאזרחים ותיקים בני 65+, אנשים עם מוגבלות ועולים חדשים לפי סעיף 14ג1), בהתאם לכללי השירות ומחלוקות הנאמנות, ובאמצעות דף ביטול העסקה המקוון."
            : "Israeli consumers may cancel distance-selling service transactions within 14 days (or up to 4 months for seniors 65+, persons with disabilities, and new immigrants per §14ג1) using our dedicated online cancellation page."}
        </p>
        <p>
          <Link href={`/${locale}/legal/cancel`} className="font-semibold text-terracotta-600 underline">
            {isHe ? "מעבר לטופס ביטול עסקה מקוון (סעיף 14ט)" : "Go to Online Transaction Cancellation Page (§14ט)"}
          </Link>
        </p>
      </Card>
    </div>
  );
}
