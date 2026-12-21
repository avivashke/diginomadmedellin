"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, MessageCircle, ShieldCheck } from "lucide-react";
import type { ServiceRow } from "@/lib/db/types";
import { Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";

export function BookingPanel({
  locale,
  providerId,
  providerName,
  services,
  commissionPercent,
  isPayPalEnabled,
  isLoggedIn,
  websiteUrl,
  whatsappPhone,
}: {
  locale: string;
  providerId: string;
  providerName: string;
  services: ServiceRow[];
  commissionPercent: number;
  isPayPalEnabled: boolean;
  isLoggedIn: boolean;
  websiteUrl?: string | null;
  whatsappPhone?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"booking" | "quote">(isPayPalEnabled ? "booking" : "quote");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [preferredDate, setPreferredDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  const selectedService = services.find((s) => s.id === serviceId);
  const waDigits = whatsappPhone ? whatsappPhone.replace(/[^0-9]/g, "") : "";
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hi ${providerName}, I found you on ColomBase (Medellín) and would like to inquire about your services.`
      )}`
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      // Return the guest to this provider page after login.
      const here = window.location.pathname + window.location.search;
      router.push(`/${locale}/auth/login?next=${encodeURIComponent(here)}`);
      return;
    }
    if (notes.trim().length < 6) {
      setError("Please describe your request in at least 6 characters.");
      return;
    }
    // Ignore double clicks before React re-renders the disabled button.
    if (submittingRef.current) return;
    submittingRef.current = true;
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
          locale,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        bookingId?: string;
        paypalApproveUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.bookingId) {
        setError(data.error ?? "Could not submit request.");
        submittingRef.current = false;
        setLoading(false);
        return;
      }
      if (data.paypalApproveUrl) {
        window.location.href = data.paypalApproveUrl;
        return;
      }
      router.push(`/${locale}/bookings/${data.bookingId}`);
      router.refresh();
    } catch {
      setError("Network error while submitting request.");
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <Card className="sticky top-24 p-6">
      <div className="flex rounded-xl bg-sand-100 p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setMode("quote")}
          className={`flex-1 rounded-lg py-2 transition-colors ${
            mode === "quote" ? "bg-white text-emerald-900 shadow-soft" : "text-ink-500"
          }`}
        >
          {locale === "he" ? "בקשת הצעת מחיר" : "Request Free Quote"}
        </button>
        <button
          type="button"
          onClick={() => setMode("booking")}
          className={`flex-1 rounded-lg py-2 transition-colors ${
            mode === "booking" ? "bg-white text-emerald-900 shadow-soft" : "text-ink-500"
          }`}
        >
          {isPayPalEnabled
            ? locale === "he"
              ? "הזמנה ב-PayPal"
              : "Book via PayPal"
            : locale === "he"
              ? "הזמנת שירות"
              : "Book Service"}
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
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
              <span>{isPayPalEnabled ? "PayPal Total" : "Estimated Rate"}</span>
              <span>{formatUsd(selectedService.price_cents)}</span>
            </div>
            <div className="mt-1 flex justify-between text-ink-500">
              <span>
                {isPayPalEnabled
                  ? `Includes ${commissionPercent}% platform protection`
                  : "No upfront charge — confirm details first"}
              </span>
            </div>
          </div>
        )}

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <Button type="submit" disabled={loading} className="w-full" size="lg">
          {loading
            ? "Sending..."
            : !isLoggedIn
              ? locale === "he"
                ? "התחבר כדי לשלוח פנייה"
                : "Log in to Send Request"
              : mode === "booking" && isPayPalEnabled
                ? `Pay with PayPal (${selectedService ? formatUsd(selectedService.price_cents) : ""})`
                : locale === "he"
                  ? "שלח פנייה ללא התחייבות"
                  : "Send Free Request"}
        </Button>

        {(waHref || websiteUrl) && (
          <div className="grid gap-2 border-t border-sand-200 pt-3">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                <MessageCircle className="h-4 w-4" />
                {locale === "he" ? "שליחת הודעה ישירה ב-WhatsApp" : "Message Directly on WhatsApp"}
              </a>
            )}
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-xs font-semibold text-ink-800 hover:bg-sand-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {locale === "he" ? "לאתר הרשמי של הספק" : "Visit Official Website"}
              </a>
            )}
          </div>
        )}

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          {isPayPalEnabled
            ? "Protected PayPal Checkout · Direct messaging included"
            : "Direct Medellín connection · No upfront fee required"}
        </p>
      </form>
    </Card>
  );
}
