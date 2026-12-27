import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale = locale as Locale;
  const titles: Record<Locale, string> = {
    en: "Online Transaction Cancellation (§14ט)",
    es: "Cancelación de transacción en línea (§14ט)",
    he: "ביטול עסקה מקוון (סעיף 14ט לחוק הגנת הצרכן)",
    ru: "Отмена онлайн-сделки (§14ט)",
  };
  const descriptions: Record<Locale, string> = {
    en: "Submit an online cancellation notice for a ColomBase booking under Israeli Consumer Protection Law §§14ג–14ה and §14ג1.",
    es: "Envía una solicitud de cancelación en línea para una reserva de ColomBase según la Ley de Protección al Consumidor de Israel §§14ג–14ה y §14ג1.",
    he: "הגשת הודעת ביטול עסקה מקוונת להזמנה ב-ColomBase בהתאם לסעיפים 14ג–14ה ו-14ג1 לחוק הגנת הצרכן.",
    ru: "Отправьте онлайн-уведомление об отмене бронирования ColomBase в соответствии с §§14ג–14ה и §14ג1 израильского закона о защите прав потребителей.",
  };
  return pageMetadata({
    locale: safeLocale,
    path: "/legal/cancel",
    title: titles[safeLocale] ?? titles.en,
    description: descriptions[safeLocale] ?? descriptions.en,
  });
}

export default function CancelTransactionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
