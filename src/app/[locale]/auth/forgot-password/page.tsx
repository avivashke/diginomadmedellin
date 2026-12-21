"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button, Card, Input } from "@/components/ui/primitives";

export const runtime = "edge";

export default function ForgotPasswordPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale ?? "en";
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; demoLink?: string } | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, type: "password_reset", locale }),
    });
    const data = (await res.json()) as { message?: string; demoLink?: string; error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to request reset link.");
      return;
    }
    setResult({ message: data.message ?? "Reset link created.", demoLink: data.demoLink });
  };

  return (
    <div className="container-page flex justify-center py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink-900">Reset your password</h1>
        <p className="mt-1 text-sm text-ink-500">
          Enter your email and we will generate a secure password reset link.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          {result && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
              <p>{result.message}</p>
              {result.demoLink && (
                <a href={result.demoLink} className="mt-1.5 inline-block font-semibold text-terracotta-600 underline">
                  Open Demo Reset Link →
                </a>
              )}
            </div>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Sending..." : "Send Reset Link"}
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-ink-500">
          <Link href={`/${locale}/auth/login`} className="underline">
            Back to login
          </Link>
        </p>
      </Card>
    </div>
  );
}
