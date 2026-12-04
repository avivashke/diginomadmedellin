"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { getDictionary, type Locale } from "@/i18n";
import { Button, Card, Input, Select } from "@/components/ui/primitives";

export default function SignupPage() {
  const params = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const locale = (params?.locale ?? "en") as Locale;
  const dict = getDictionary(locale);
  const router = useRouter();

  const initialRole = searchParams?.get("role") === "provider" ? "provider" : "customer";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<Locale>(locale);
  const [role, setRole] = useState<"customer" | "provider">(initialRole);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demoVerifyUrl, setDemoVerifyUrl] = useState<string | null>(null);
  const [nextUrl, setNextUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentAccepted) {
      setError(
        locale === "he"
          ? "יש לאשר את מדיניות הפרטיות ותנאי השימוש לפני יצירת חשבון."
          : "Please accept the Privacy Policy and Terms of Service before signing up."
      );
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          preferredLanguage,
          role,
          consentAccepted,
          marketingOptIn,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        demoVerifyUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Signup failed.");
        setLoading(false);
        return;
      }
      if (data.demoVerifyUrl) {
        setDemoVerifyUrl(data.demoVerifyUrl);
        setNextUrl(data.redirectTo ?? `/${preferredLanguage}/dashboard`);
        setLoading(false);
      } else {
        router.push(data.redirectTo ?? `/${preferredLanguage}/dashboard`);
        router.refresh();
      }
    } catch {
      setError("Network error while creating account.");
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex justify-center py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink-900">{dict.auth.signupTitle}</h1>
        <p className="mt-1 text-sm text-ink-500">{dict.auth.signupSubtitle}</p>

        {demoVerifyUrl ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold">Account created! Verify your email (Demo Mode):</p>
            <a
              href={demoVerifyUrl}
              className="block rounded-xl bg-emerald-800 px-4 py-2.5 text-center font-semibold text-white hover:bg-emerald-900"
            >
              Click to Verify Email & Continue →
            </a>
            {nextUrl && (
              <button
                type="button"
                onClick={() => {
                  router.push(nextUrl);
                  router.refresh();
                }}
                className="w-full text-center text-xs text-ink-600 underline"
              >
                Or skip verification for now
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="signup-name" className="mb-1 block text-xs font-semibold text-ink-700">{dict.auth.fullName}</label>
              <Input
                id="signup-name"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Maya Cohen"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="mb-1 block text-xs font-semibold text-ink-700">{dict.auth.email}</label>
              <Input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maya@example.com"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="mb-1 block text-xs font-semibold text-ink-700">{dict.auth.password}</label>
              <Input
                id="signup-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
              />
            </div>

            <div>
              <label htmlFor="signup-lang" className="mb-1 block text-xs font-semibold text-ink-700">{dict.auth.language}</label>
              <Select
                id="signup-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Locale)}
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="he">עברית (Hebrew)</option>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-700">{dict.auth.roleLabel}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole("customer")}
                  className={`rounded-xl border p-3 text-start text-xs font-semibold transition-all ${
                    role === "customer"
                      ? "border-terracotta-500 bg-terracotta-50 text-terracotta-700"
                      : "border-sand-300 bg-white text-ink-700"
                  }`}
                >
                  {dict.auth.roleCustomer}
                </button>
                <button
                  type="button"
                  onClick={() => setRole("provider")}
                  className={`rounded-xl border p-3 text-start text-xs font-semibold transition-all ${
                    role === "provider"
                      ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                      : "border-sand-300 bg-white text-ink-700"
                  }`}
                >
                  {dict.auth.roleProvider}
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-sand-200 bg-sand-50 p-3 text-xs text-ink-700">
              <p className="font-medium text-ink-900">
                {locale === "he"
                  ? "מסירת הפרטים נעשית מרצונך לשם יצירת חשבון וניהול הזמנות (סעיף 11 לתיקון 13). באפשרותך לייצא או למחוק את המידע בהגדרות."
                  : "Providing your details is voluntary to operate your account and bookings (Israel Amendment 13 §11 / Ley 1581)."}
              </p>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-800"
                  required
                />
                <span>
                  {locale === "he" ? "אני מסכים/ה ל" : "I accept the "}
                  <Link href={`/${locale}/legal/terms`} className="font-semibold text-terracotta-600 underline">
                    {dict.footer.terms}
                  </Link>
                  {" & "}
                  <Link href={`/${locale}/legal/privacy`} className="font-semibold text-terracotta-600 underline">
                    {dict.footer.privacy}
                  </Link>
                  .
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-800"
                />
                <span>
                  {locale === "he"
                    ? "אשמח לקבל עדכונים ומבצעים בדוא\"ל (סעיף 30א לחוק התקשורת — ניתן להסרה בכל עת)."
                    : "Optional: Send me service updates and offers by email (§30a opt-in; unsubscribe anytime)."}
                </span>
              </label>
            </div>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Creating account..." : dict.auth.signupBtn}
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-ink-500">
          {dict.auth.hasAccount}{" "}
          <Link href={`/${locale}/auth/login`} className="font-semibold text-terracotta-600 hover:underline">
            {dict.nav.login}
          </Link>
        </p>
      </Card>
    </div>
  );
}
