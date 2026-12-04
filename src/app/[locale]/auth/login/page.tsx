"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Mail, ShieldCheck, Sparkles } from "lucide-react";
import { getDictionary, type Locale } from "@/i18n";
import { Button, Card, Input } from "@/components/ui/primitives";
import { SEED_PASSWORD_PLAIN } from "@/lib/db/seed-data";

export default function LoginPage() {
  const params = useParams<{ locale: string }>();
  const locale = (params?.locale ?? "en") as Locale;
  const dict = getDictionary(locale);
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [magicInfo, setMagicInfo] = useState<{ message: string; demoLink?: string } | null>(null);
  const [googleNotice, setGoogleNotice] = useState(false);

  const submitLogin = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, locale }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        needsAdminSetup?: boolean;
        error?: string;
      };
      if (!res.ok) {
        if (data.needsAdminSetup) {
          router.push(`/${locale}/auth/admin-setup`);
          return;
        }
        setError(data.error ?? "Invalid credentials.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo ?? `/${locale}/dashboard`);
      router.refresh();
    } catch {
      setError("Network error while logging in.");
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    if (!email) {
      setError("Enter your email first to receive a magic link.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, type: "magic_link", locale }),
    });
    const data = (await res.json()) as { message?: string; demoLink?: string; error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Could not send magic link.");
      return;
    }
    setMagicInfo({ message: data.message ?? "Link created.", demoLink: data.demoLink });
  };

  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-md space-y-5">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-2 text-emerald-800">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Cloudflare D1 Auth</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">{dict.auth.loginTitle}</h1>
          <p className="mt-1 text-sm text-ink-500">{dict.auth.loginSubtitle}</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitLogin(email, password);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label htmlFor="login-email" className="mb-1 block text-xs font-semibold text-ink-700">{dict.auth.email}</label>
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-ink-700">{dict.auth.password}</label>
                <Link
                  href={`/${locale}/auth/forgot-password`}
                  className="text-xs text-terracotta-600 hover:underline"
                >
                  {dict.auth.forgotLink}
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

            {magicInfo && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <p>{magicInfo.message}</p>
                {magicInfo.demoLink && (
                  <a
                    href={magicInfo.demoLink}
                    className="mt-1.5 inline-block font-semibold text-terracotta-600 underline break-all"
                  >
                    Open Demo Magic Link →
                  </a>
                )}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Signing in..." : dict.auth.loginBtn}
            </Button>
          </form>

          <div className="mt-4 grid gap-2">
            <Button type="button" variant="outline" onClick={handleMagicLink} disabled={loading}>
              <Mail className="h-4 w-4" />
              {dict.auth.magicLinkBtn}
            </Button>
            <Button type="button" variant="outline" onClick={() => setGoogleNotice((v) => !v)}>
              {dict.auth.googleBtn}
            </Button>
            {googleNotice && (
              <div className="rounded-xl bg-sand-100 p-3 text-xs text-ink-700">
                To enable live Google OAuth on Cloudflare Pages, add <code>GOOGLE_CLIENT_ID</code> and{" "}
                <code>GOOGLE_CLIENT_SECRET</code> in Cloudflare Pages → Settings → Environment variables.
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-ink-500">
            {dict.auth.noAccount}{" "}
            <Link href={`/${locale}/auth/signup`} className="font-semibold text-terracotta-600 hover:underline">
              {dict.nav.signup}
            </Link>
          </p>
        </Card>

        {/* One-Click Demo Accounts (only displayed in non-production preview environments) */}
        {process.env.NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS === "true" && (
          <Card className="border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
              <Sparkles className="h-4 w-4 text-terracotta-500" />
              {dict.auth.demoAccounts}
            </div>
            <div className="mt-3 grid gap-2">
              {[
                { label: "Customer (Alex Rivera → /dashboard)", email: "customer@nomadhub.test" },
                { label: "Provider (Camila Restrepo → /provider)", email: "provider@nomadhub.test" },
              ].map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  disabled={loading}
                  onClick={() => void submitLogin(demo.email, SEED_PASSWORD_PLAIN)}
                  className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-start text-xs font-medium text-ink-800 hover:border-emerald-700 hover:bg-emerald-50"
                >
                  <span>{demo.label}</span>
                  <span className="font-semibold text-emerald-800">Log in →</span>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
