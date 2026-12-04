"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";

const CONSENT_KEY = "colombase_cookie_consent_v1";

export function CookieConsentBanner({ locale }: { locale: Locale }) {
  const [visible, setVisible] = useState(false);
  const isHe = locale === "he";

  useEffect(() => {
    try {
      if (!localStorage.getItem(CONSENT_KEY)) setVisible(true);
    } catch {}
  }, []);

  if (!visible) return null;

  const choose = (choice: "essential" | "all") => {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
    } catch {}
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label={isHe ? "הודעת פרטיות ועוגיות" : "Privacy and cookie notice"}
      className="fixed bottom-4 start-4 end-24 z-40 max-w-xl rounded-2xl border border-emerald-800 bg-white p-4 text-xs text-ink-900 shadow-card"
    >
      <p className="leading-relaxed">
        {isHe ? (
          <>
            <strong>פרטיות ושקיפות (תיקון 13 לחוק הגנת הפרטיות):</strong>{" "}
            האתר משתמש בעוגיית אימות חיונית (<code>nomadhub_session</code>) ובשמירת העדפות נגישות מקומית.
          </>
        ) : (
          <>
            <strong>Privacy &amp; Cookies (Israel Amendment 13 / Ley 1581):</strong>{" "}
            We use essential HTTP-only authentication cookies (<code>nomadhub_session</code>) and local accessibility preferences.
          </>
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => choose("all")}
          className="rounded-xl bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900"
        >
          {isHe ? "אישור" : "Accept"}
        </button>
        <button
          type="button"
          onClick={() => choose("essential")}
          className="rounded-xl border border-sand-300 px-3 py-1.5 font-medium text-ink-900 hover:bg-sand-100"
        >
          {isHe ? "חיוני בלבד" : "Essential only"}
        </button>
        <Link href={`/${locale}/legal/privacy`} className="font-semibold text-terracotta-600 underline">
          {isHe ? "מדיניות פרטיות" : "Privacy Policy"}
        </Link>
        <Link href={`/${locale}/legal/cancel`} className="font-semibold text-terracotta-600 underline">
          {isHe ? "ביטול עסקה" : "Cancel Transaction"}
        </Link>
      </div>
    </aside>
  );
}
