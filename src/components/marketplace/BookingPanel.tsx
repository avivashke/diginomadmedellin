"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import type { ServiceRow } from "@/lib/db/types";
import { Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";

export function BookingPanel({
  locale,
  providerId,
  providerName,
  services,
  commissionPercent,
  isMockPayments,
  isLoggedIn,
}: {
  locale: string;
  providerId: string;
  providerName: string;
  services: ServiceRow[];
  commissionPercent: number;
  isMockPayments: boolean;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"booking" | "quote">("booking");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [preferredDate, setPreferredDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedService = services.find((s) => s.id === serviceId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      router.push(`/${locale}/auth/login?next=/${locale}/providers`);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingType: mode,
          providerId,
          serviceId: mode === "booking" ? serviceId || undefined : undefined,
          preferredDate: preferredDate || undefined,
          notes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; bookingId?: string; error?: string };
      if (!res.ok || !data.bookingId) {
        setError(data.error ?? "Could not create booking.");
        setLoading(false);
        return;
      }
      router.push(`/${locale}/bookings/${data.bookingId}`);
      router.refresh();
    } catch {
      setError("Network error while submitting request.");
      setLoading(false);
    }
  };

  return (
    <Card className="sticky top-24 p-6">
      <div className="flex rounded-xl bg-sand-100 p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setMode("booking")}
          className={`flex-1 rounded-lg py-2 transition-colors ${
            mode === "booking" ? "bg-white text-emerald-900 shadow-soft" : "text-ink-500"
          }`}
        >
          Book Fixed Service
        </button>
        <button
          type="button"
          onClick={() => setMode("quote")}
          className={`flex-1 rounded-lg py-2 transition-colors ${
            mode === "quote" ? "bg-white text-emerald-900 shadow-soft" : "text-ink-500"
          }`}
        >
          Request Quote
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {mode === "booking" && services.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">Select Service</label>
            <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} — {formatUsd(s.price_cents)}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-700">Preferred Date</label>
          <Input
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-700">
            Describe your request for {providerName}
          </label>
          <Textarea
            required
            minLength={6}
            rows={3}
            placeholder="Share your timeline, neighborhood, and details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {mode === "booking" && selectedService && (
          <div className="rounded-xl bg-sand-100 p-3 text-xs text-ink-700">
            <div className="flex justify-between font-semibold text-ink-900">
              <span>Escrow total</span>
              <span>{formatUsd(selectedService.price_cents)}</span>
            </div>
            <div className="mt-1 flex justify-between text-ink-500">
              <span>Includes {commissionPercent}% platform protection</span>
              <span>14-day auto-release</span>
            </div>
          </div>
        )}

        {isMockPayments && mode === "booking" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <strong>Mock Payments Mode:</strong> Stripe Connect keys not set — escrow capture is simulated safely for demo.
          </div>
        )}

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <Button type="submit" disabled={loading} className="w-full" size="lg">
          {loading
            ? "Processing..."
            : !isLoggedIn
              ? "Log in to Book"
              : mode === "booking"
                ? `Pay & Hold in Escrow (${selectedService ? formatUsd(selectedService.price_cents) : ""})`
                : "Send Quote Request"}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          Funds released only after you confirm completion
        </p>
      </form>
    </Card>
  );
}
