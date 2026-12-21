"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Button, Card, Input } from "@/components/ui/primitives";

export const runtime = "edge";

export default function AdminSetupPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale ?? "he";
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/admin-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, setupCode, password, locale }),
      });
      const data = (await res.json()) as { ok?: boolean; redirectTo?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Setup failed.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo ?? `/${locale}/admin`);
      router.refresh();
    } catch {
      setError("Network error.");
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex justify-center py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-2 text-emerald-800">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">One-Time Admin Setup</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">
          {locale === "he" ? "הגדרת סיסמת אדמין חד-פעמית" : "Claim Admin Password (One-Time)"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          {locale === "he"
            ? "בחר את סיסמת האדמין שלך פעם אחת. לאחר השמירה ב-Cloudflare, עמוד ההגדרה יינעל לצמיתות."
            : "Set your private admin password once. After saving to Cloudflare, this setup page is permanently locked."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">Admin Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">One-Time Setup Code</label>
            <Input
              type="password"
              required
              value={setupCode}
              onChange={(e) => setSetupCode(e.target.value)}
              placeholder="Paste your one-time setup code"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">
              Choose Admin Password (min 10 chars)
            </label>
            <Input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">Confirm Password</label>
            <Input
              type="password"
              required
              minLength={10}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••"
            />
          </div>

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <Button type="submit" disabled={loading} variant="secondary" size="lg" className="w-full">
            <LockKeyhole className="h-4 w-4" />
            {loading ? "Saving & Locking..." : "Set Admin Password & Log In"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
