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
    path: "/legal/privacy",
    title: locale === "he" ? "מדיניות פרטיות (תיקון 13)" : "Privacy Policy",
    description:
      "ColomBase Privacy Policy under Israel's Protection of Privacy Law (Amendment 13, 2025) and Colombia's Ley 1581.",
  });
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isHe = locale === "he";

  return (
    <div className="container-page max-w-3xl py-12" dir={isHe ? "rtl" : "ltr"}>
      <Badge variant="emerald">
        {isHe ? "עודכן: 04.12.2026 · תואם תיקון 13 ו-Ley 1581" : "Updated 04.12.2026 · Israel Amendment 13 & Ley 1581"}
      </Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900">
        {isHe ? "מדיניות פרטיות ואבטחת מידע" : "Privacy & Data Protection Policy"}
      </h1>
      <Card className="mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <p>
          <strong>{isHe ? "בעל השליטה במאגר:" : "Data Controller:"}</strong> אביב אשכנזי (Aviv Ashkenazi) ·{" "}
          <a href="mailto:avivashke95@gmail.com" className="text-terracotta-600 underline">
            avivashke95@gmail.com
          </a>
        </p>
        <h2 className="font-semibold text-ink-900">
          {isHe ? "1. פירוט סעיף 11 (תיקון 13 לחוק הגנת הפרטיות)" : "1. Information Collected & Statutory Notice (§11 Amendment 13)"}
        </h2>
        <p>
          {isHe
            ? "מסירת הפרטים (שם, דוא\"ל, שפה, הודעות, הזמנות ובספקי שירות — מסמכי אימות) נעשית מרצונך החופשי לשם הפעלת החשבון, התאמת ספקי שירות ב-Medellín ותיווך בנאמנות (Escrow). ללא פרטים אלו לא ניתן לבצע הזמנות או לאמת ספקים."
            : "We collect account profile data, bookings, chat messages, and provider onboarding documents solely to operate marketplace matching and escrow bookings. Providing this data is voluntary, though required to create bookings or verify providers."}
        </p>
        <h2 className="font-semibold text-ink-900">
          {isHe ? "2. מקבלי מידע והעברה מחוץ לישראל" : "2. Sub-processors & International Transfers"}
        </h2>
        <p>
          {isHe
            ? "המידע נשמר בתשתיות ענן מאובטחות (Cloudflare D1 / Workers / Pages). עיבוד תשלומים והתראות אימייל/וואטסאפ מועבר אך ורק לספקי התשתית הרלוונטיים לפי הצורך המבצעי."
            : "Data is hosted on Cloudflare D1/Pages infrastructure. Payment processing and notifications (PayPal when configured, Resend, WhatsApp Cloud API when configured) receive only data needed to execute your request."}
        </p>
        <h2 className="font-semibold text-ink-900">
          {isHe ? "3. זכויות עיון, תיקון ומחיקה (סעיפים 13–14)" : "3. Your Rights: Access, Export & Full Deletion"}
        </h2>
        <p>
          {isHe
            ? "בהגדרות החשבון תוכלו להוריד בכל עת ייצוא JSON מלא של המידע או למחוק ולטשטש לצמיתות את הפרופיל, מסמכי הספק, ההודעות, תיאורי ההזמנות ואסימוני ההתחברות."
            : "From Account Settings you can download a full JSON export or permanently erase and anonymize your profile, provider documents, messages, booking notes, and auth tokens."}
        </p>
        <p>
          <Link href={`/${locale}/settings`} className="font-semibold text-terracotta-600 underline">
            {isHe ? "מעבר להגדרות החשבון (ייצוא ומחיקה)" : "Go to Account Settings (Export / Delete Data)"}
          </Link>
        </p>
      </Card>
    </div>
  );
}
