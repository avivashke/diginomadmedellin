import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Plus_Jakarta_Sans, Fraunces, Heebo } from "next/font/google";
import { DEFAULT_LOCALE, LOCALES, getDictionary, isRtl, isValidLocale, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AccessibilityWidget } from "@/components/compliance/AccessibilityWidget";
import { CookieConsentBanner } from "@/components/compliance/CookieConsentBanner";
import { RegisterSW } from "@/components/pwa/RegisterSW";
import { JsonLd } from "@/components/seo/JsonLd";
import { OG_LOCALES, organizationJsonLd, seoCopy, websiteJsonLd } from "@/lib/seo";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const copy = seoCopy(safeLocale);

  return {
    title: { default: `${copy.homeTitle} | ColomBase`, template: "%s | ColomBase" },
    description: copy.homeDescription,
    keywords: copy.keywords,
    openGraph: {
      locale: OG_LOCALES[safeLocale],
      alternateLocale: LOCALES.filter((l) => l !== safeLocale).map((l) => OG_LOCALES[l]),
      siteName: "ColomBase",
      type: "website",
    },
    twitter: { card: "summary_large_image" },
  };
}

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "cyrillic-ext"],
  variable: "--font-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  variable: "--font-hebrew",
  display: "swap",
});

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const safeLocale: Locale = locale;
  const dict = getDictionary(safeLocale);
  const rtl = isRtl(safeLocale);

  let user: { id: string; fullName: string; role: "customer" | "provider" | "admin" } | null = null;
  try {
    const profile = await getCurrentUser();
    if (profile) {
      user = { id: profile.id, fullName: profile.full_name, role: profile.role };
    }
  } catch {
    user = null;
  }

  return (
    <html
      lang={safeLocale}
      dir={rtl ? "rtl" : "ltr"}
      className={`${jakarta.variable} ${fraunces.variable} ${heebo.variable}`}
    >
      <body className={rtl ? "font-[var(--font-hebrew)]" : "font-sans"}>
        <a href="#main-content" className="skip-link">
          {safeLocale === "he" ? "דלג לתוכן הראשי" : safeLocale === "es" ? "Saltar al contenido principal" : "Skip to main content"}
        </a>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd(safeLocale)]} />
        <RegisterSW />
        <div className="flex min-h-screen flex-col">
          <Navbar locale={safeLocale} dict={dict} user={user} />
          <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
          <Footer locale={safeLocale} dict={dict} />
        </div>
        <AccessibilityWidget locale={safeLocale} />
        <CookieConsentBanner locale={safeLocale} />
      </body>
    </html>
  );
}
