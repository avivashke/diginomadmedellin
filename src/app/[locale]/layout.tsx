import React from "react";
import { notFound } from "next/navigation";
import { Plus_Jakarta_Sans, Fraunces, Heebo } from "next/font/google";
import { getDictionary, isRtl, isValidLocale, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RegisterSW } from "@/components/pwa/RegisterSW";

export const runtime = "edge";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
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
        <RegisterSW />
        <div className="flex min-h-screen flex-col">
          <Navbar locale={safeLocale} dict={dict} user={user} />
          <main className="flex-1">{children}</main>
          <Footer locale={safeLocale} dict={dict} />
        </div>
      </body>
    </html>
  );
}
