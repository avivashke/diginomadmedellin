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
    path: "/legal/accessibility",
    title: locale === "he" ? 'הצהרת נגישות (ת"י 5568)' : "Accessibility Statement",
    description:
      "ColomBase Accessibility Statement under Israeli Standard IS 5568 / WCAG 2.1 Level AA and Equal Rights Regulations.",
  });
}

export default async function AccessibilityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isHe = locale === "he";

  return (
    <div className="container-page max-w-3xl py-12" dir={isHe ? "rtl" : "ltr"}>
      <Badge variant="emerald">ת&quot;י 5568 · WCAG 2.1 Level AA</Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900">
        {isHe ? "הצהרת נגישות — ColomBase" : "Accessibility Statement — ColomBase"}
      </h1>
      <Card className="mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <p>
          {isHe
            ? "פלטפורמת ColomBase מותאמת לתקן הישראלי לנגישות תכנים באינטרנט (ת\"י 5568, רמה AA) ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע\"ג–2013."
            : "ColomBase conforms to Israeli Standard IS 5568 / WCAG 2.1 Level AA and the Equal Rights for Persons with Disabilities Regulations."}
        </p>
        <ul className="list-disc space-y-1.5 ps-5">
          <li>{isHe ? "קישור דילוג לתוכן הראשי וניווט מקלדת מלא (Skip Link, Focus Visible)." : "Skip-to-content link and full keyboard navigation."}</li>
          <li>{isHe ? "סרגל נגישות צף (Alt+A): הגדלת/הקטנת טקסט, ניגודיות גבוהה, הדגשת קישורים, עצירת אנימציות וגופן קריא." : "Floating Accessibility Toolbar (Alt+A): font sizing, high contrast, link highlighting, reduced motion, and readable font."}</li>
          <li>{isHe ? "ניגודיות צבעים העומדת בסף AA (לפחות 4.5:1) ותמיכה בהפחתת תנועה." : "WCAG AA color contrast (>= 4.5:1) and prefers-reduced-motion support."}</li>
          <li>{isHe ? "תמיכה מלאה בשפה העברית וכיווניות RTL." : "Full Hebrew RTL layout and accessible form labels & error alerts."}</li>
        </ul>
        <p>
          <strong>{isHe ? "רכז הנגישות:" : "Accessibility Coordinator:"}</strong> אביב אשכנזי (Aviv Ashkenazi) ·{" "}
          <a href="mailto:avivashke95@gmail.com" className="text-terracotta-600 underline">
            avivashke95@gmail.com
          </a>
        </p>
        <p className="text-xs text-ink-500">
          {isHe ? "תאריך עדכון אחרון של ההצהרה: 04.12.2026" : "Last updated: 04.12.2026"}
        </p>
      </Card>
    </div>
  );
}
