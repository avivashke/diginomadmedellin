"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";

export function BundleBookButton({
  locale,
  bundleId,
  priceCents,
  isLoggedIn,
}: {
  locale: string;
  bundleId: string;
  priceCents: number;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("Arriving in Medellín soon — please coordinate my relocation package.");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      router.push(`/${locale}/auth/login?next=/${locale}/bundles`);
      return;
    }
    if (notes.trim().length < 4) {
      setError("Please add a short note (at least 4 characters).");
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");
    let res: Response;
    try {
      res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingType: "bundle",
          bundleId,
          preferredDate: date || undefined,
          notes,
          locale,
        }),
      });
    } catch {
      setError("Network error while submitting request.");
      submittingRef.current = false;
      setLoading(false);
      return;
    }
    const data = (await res.json()) as {
      bookingId?: string;
      paypalApproveUrl?: string;
      error?: string;
    };
    if (!res.ok || !data.bookingId) {
      setError(data.error ?? "Failed to request bundle.");
      submittingRef.current = false;
      setLoading(false);
      return;
    }
    if (data.paypalApproveUrl) {
      window.location.href = data.paypalApproveUrl;
      return;
    }
    router.push(`/${locale}/bookings/${data.bookingId}`);
  };

  if (!open) {
    return (
      <Button
        type="button"
        className="mt-6 w-full"
        onClick={() => {
          if (!isLoggedIn) {
            router.push(`/${locale}/auth/login?next=/${locale}/bundles`);
            return;
          }
          setOpen(true);
        }}
      >
        Book Bundle — {formatUsd(priceCents)}
      </Button>
    );
  }

  return (
    <form onSubmit={handleBook} noValidate className="mt-5 space-y-2.5 rounded-xl bg-sand-100 p-3.5">
      <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <Input
        required
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Arrival date & neighborhood preference"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={loading} className="flex-1">
          {loading ? "Capturing Escrow..." : "Confirm & Hold Escrow"}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
