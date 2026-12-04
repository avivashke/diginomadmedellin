"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Globe, Menu, ShieldCheck, X, LogOut } from "lucide-react";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

interface NavbarProps {
  locale: Locale;
  dict: Dictionary;
  user: {
    id: string;
    fullName: string;
    role: "customer" | "provider" | "admin";
  } | null;
}

export function Navbar({ locale, dict, user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const switchLocale = (target: Locale) => {
    const parts = pathname.split("/").filter(Boolean);
    if (parts.length > 0 && (LOCALES as readonly string[]).includes(parts[0])) {
      parts[0] = target;
    } else {
      parts.unshift(target);
    }
    router.push(`/${parts.join("/")}`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(`/${locale}`);
    router.refresh();
  };

  const portalHref =
    user?.role === "admin"
      ? `/${locale}/admin`
      : user?.role === "provider"
        ? `/${locale}/provider`
        : `/${locale}/dashboard`;

  const portalLabel =
    user?.role === "admin"
      ? dict.nav.admin
      : user?.role === "provider"
        ? dict.nav.providerPortal
        : dict.nav.dashboard;

  return (
    <header className="sticky top-0 z-40 border-b border-sand-300/80 bg-sand-50/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href={`/${locale}`} className="flex items-center gap-2.5 font-display text-lg font-bold text-emerald-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-sand-50 shadow-soft">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="tracking-tight">ColomBase</span>
          <span className="hidden rounded-full bg-terracotta-100 px-2 py-0.5 font-sans text-[11px] font-semibold text-terracotta-700 sm:inline">
            Medellín
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 text-sm font-medium text-ink-700 md:flex">
          <Link href={`/${locale}/providers`} className="hover:text-terracotta-600 transition-colors">
            {dict.nav.providers}
          </Link>
          <Link href={`/${locale}/bundles`} className="hover:text-terracotta-600 transition-colors">
            {dict.nav.bundles}
          </Link>
          <Link href={`/${locale}/cities/medellin`} className="hover:text-terracotta-600 transition-colors">
            Medellín
          </Link>
          <Link href={`/${locale}/legal/cancel`} className="hover:text-terracotta-600 transition-colors">
            {locale === "he" ? "ביטול עסקה" : "Cancel Transaction"}
          </Link>
          {!user && (
            <Link href={`/${locale}/auth/signup?role=provider`} className="hover:text-terracotta-600 transition-colors">
              {dict.nav.becomeProvider}
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-1 rounded-xl border border-sand-300 bg-white px-2 py-1 text-xs">
            <Globe className="h-3.5 w-3.5 text-ink-500" />
            {LOCALES.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => switchLocale(loc)}
                className={`rounded-lg px-2 py-0.5 font-medium transition-colors ${
                  loc === locale
                    ? "bg-emerald-800 text-white"
                    : "text-ink-700 hover:bg-sand-100"
                }`}
              >
                {loc.toUpperCase()}
              </button>
            ))}
          </div>

          {user ? (
            <>
              <Link
                href={portalHref}
                className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                {portalLabel}
              </Link>
              <Link
                href={`/${locale}/settings`}
                className="rounded-xl border border-sand-300 bg-white px-3 py-2 text-xs font-medium text-ink-700 hover:bg-sand-100"
              >
                {dict.nav.settings}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={dict.nav.logout}
                className="rounded-xl p-2 text-ink-500 hover:bg-sand-200 hover:text-ink-900"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href={`/${locale}/auth/login`}
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-sand-200"
              >
                {dict.nav.login}
              </Link>
              <Link
                href={`/${locale}/auth/signup`}
                className="rounded-xl bg-terracotta-500 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-terracotta-600"
              >
                {dict.nav.signup}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl p-2 text-ink-700 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={locale === "he" ? "פתח/סגור תפריט ניווט" : "Toggle navigation menu"}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-sand-300 bg-sand-50 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium">
            <Link href={`/${locale}/providers`} onClick={() => setOpen(false)}>
              {dict.nav.providers}
            </Link>
            <Link href={`/${locale}/bundles`} onClick={() => setOpen(false)}>
              {dict.nav.bundles}
            </Link>
            <Link href={`/${locale}/cities/medellin`} onClick={() => setOpen(false)}>
              Medellín Guide
            </Link>
            <Link href={`/${locale}/legal/cancel`} onClick={() => setOpen(false)}>
              {locale === "he" ? "ביטול עסקה" : "Cancel Transaction"}
            </Link>
            <div className="flex gap-2 pt-2">
              {LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    switchLocale(loc);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    loc === locale ? "bg-emerald-800 text-white" : "border border-sand-300 bg-white"
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              {user ? (
                <>
                  <Link
                    href={portalHref}
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-xl bg-emerald-800 px-4 py-2 text-center text-white"
                  >
                    {portalLabel}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-sand-300 bg-white px-4 py-2"
                  >
                    {dict.nav.logout}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={`/${locale}/auth/login`}
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-xl border border-sand-300 bg-white px-4 py-2 text-center"
                  >
                    {dict.nav.login}
                  </Link>
                  <Link
                    href={`/${locale}/auth/signup`}
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-xl bg-terracotta-500 px-4 py-2 text-center text-white"
                  >
                    {dict.nav.signup}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
