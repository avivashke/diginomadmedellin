"use client";

import React, { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button, Card, Input } from "@/components/ui/primitives";

export const runtime = "edge";

export default function ResetPasswordPage() {
  const params = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const locale = params?.locale ?? "en";
  const token = searchParams?.get("token") ?? "";
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = (await res.json()) as { error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Reset failed.");
      return;
    }
    setDone(true);
    setTimeout(() => router.push(`/${locale}/auth/login`), 1200);
  };

  return (
    <div className="container-page flex justify-center py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink-900">Choose a new password</h1>
        {done ? (
          <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
            Password updated! Redirecting to login...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              type="password"
              required
              minLength={8}
              placeholder="New password (min 8 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Button type="submit" disabled={loading || !token} className="w-full">
              {loading ? "Saving..." : "Update Password"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
