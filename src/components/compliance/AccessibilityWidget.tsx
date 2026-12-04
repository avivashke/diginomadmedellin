"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";

interface A11yPrefs {
  fontScale: number;
  highContrast: boolean;
  highlightLinks: boolean;
  reduceMotion: boolean;
  readableFont: boolean;
}

const KEY = "colombase_a11y_v1";
const DEFAULTS: A11yPrefs = {
  fontScale: 100,
  highContrast: false,
  highlightLinks: false,
  reduceMotion: false,
  readableFont: false,
};

function readPrefs(): A11yPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const p = JSON.parse(raw) as Partial<A11yPrefs>;
    return {
      fontScale: typeof p.fontScale === "number" ? Math.min(140, Math.max(90, p.fontScale)) : 100,
      highContrast: Boolean(p.highContrast),
      highlightLinks: Boolean(p.highlightLinks),
      reduceMotion: Boolean(p.reduceMotion),
      readableFont: Boolean(p.readableFont),
    };
  } catch {
    return DEFAULTS;
  }
}

function applyPrefs(p: A11yPrefs) {
  const root = document.documentElement;
  root.style.fontSize = `${p.fontScale}%`;
  root.setAttribute("data-a11y-contrast", String(p.highContrast));
  root.setAttribute("data-a11y-links", String(p.highlightLinks));
  root.setAttribute("data-a11y-motion", String(p.reduceMotion));
  root.setAttribute("data-a11y-font", String(p.readableFont));
}

export function AccessibilityWidget({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULTS);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isHe = locale === "he";

  useEffect(() => {
    const loaded = readPrefs();
    setPrefs(loaded);
    applyPrefs(loaded);
  }, []);

  useEffect(() => {
    applyPrefs(prefs);
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === "a" || e.key === "A")) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed bottom-4 end-4 z-50">
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls="colombase-a11y-panel"
        aria-label={isHe ? "תפריט נגישות (Alt+A)" : "Accessibility menu (Alt+A)"}
        onClick={() => setOpen((v) => !v)}
        className="rounded-xl bg-emerald-800 px-3.5 py-2.5 text-xs font-bold text-white shadow-card hover:bg-emerald-900"
      >
        ♿ {isHe ? "נגישות" : "Accessibility"}
      </button>

      {open && (
        <div
          id="colombase-a11y-panel"
          role="dialog"
          aria-modal="false"
          aria-label={isHe ? "התאמות נגישות לפי ת״י 5568" : "IS 5568 Accessibility Tools"}
          className="mt-2 w-72 rounded-2xl border border-sand-300 bg-white p-4 text-xs text-ink-900 shadow-card"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink-900">
              {isHe ? 'התאמות נגישות (ת"י 5568)' : "Accessibility (IS 5568 / WCAG AA)"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                btnRef.current?.focus();
              }}
              aria-label={isHe ? "סגור תפריט נגישות" : "Close accessibility menu"}
              className="rounded-lg px-2 py-1 text-ink-700 hover:bg-sand-100"
            >
              ✕
            </button>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between rounded-xl border border-sand-200 px-3 py-2">
              <span>{isHe ? `גודל טקסט (${prefs.fontScale}%)` : `Font size (${prefs.fontScale}%)`}</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, fontScale: Math.max(90, p.fontScale - 10) }))}
                  className="rounded border border-sand-300 px-2 py-1 font-bold"
                  aria-label="Decrease text size"
                >
                  A−
                </button>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, fontScale: Math.min(140, p.fontScale + 10) }))}
                  className="rounded border border-sand-300 px-2 py-1 font-bold"
                  aria-label="Increase text size"
                >
                  A+
                </button>
              </div>
            </div>

            <button
              type="button"
              aria-pressed={prefs.highContrast}
              onClick={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.highContrast ? "border-emerald-800 bg-emerald-50 text-emerald-900" : "border-sand-200"
              }`}
            >
              {isHe ? "ניגודיות גבוהה" : "High contrast mode"}
            </button>

            <button
              type="button"
              aria-pressed={prefs.highlightLinks}
              onClick={() => setPrefs((p) => ({ ...p, highlightLinks: !p.highlightLinks }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.highlightLinks ? "border-emerald-800 bg-emerald-50 text-emerald-900" : "border-sand-200"
              }`}
            >
              {isHe ? "הדגשת קישורים" : "Highlight links"}
            </button>

            <button
              type="button"
              aria-pressed={prefs.reduceMotion}
              onClick={() => setPrefs((p) => ({ ...p, reduceMotion: !p.reduceMotion }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.reduceMotion ? "border-emerald-800 bg-emerald-50 text-emerald-900" : "border-sand-200"
              }`}
            >
              {isHe ? "עצירת אנימציות" : "Reduce motion"}
            </button>

            <button
              type="button"
              aria-pressed={prefs.readableFont}
              onClick={() => setPrefs((p) => ({ ...p, readableFont: !p.readableFont }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.readableFont ? "border-emerald-800 bg-emerald-50 text-emerald-900" : "border-sand-200"
              }`}
            >
              {isHe ? "גופן קריא" : "Readable font"}
            </button>

            <div className="mt-1 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPrefs(DEFAULTS)}
                className="rounded-lg border border-sand-300 px-2.5 py-1.5 font-medium"
              >
                {isHe ? "איפוס" : "Reset"}
              </button>
              <Link
                href={`/${locale}/legal/accessibility`}
                onClick={() => setOpen(false)}
                className="font-semibold text-terracotta-600 underline"
              >
                {isHe ? "הצהרת נגישות" : "Accessibility Statement"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
