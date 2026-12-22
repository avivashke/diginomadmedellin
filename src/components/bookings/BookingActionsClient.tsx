"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send, ShieldAlert, Star } from "lucide-react";
import type { BookingDetail } from "@/lib/db/queries";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";
import { formatDate, formatUsd, type PaymentNotice } from "@/lib/utils";

export function BookingActionsClient({
  booking,
  viewerRole,
  isCustomer,
  isProvider,
  isAdmin,
  locale,
  notice = null,
  escrowPaymentsEnabled = false,
}: {
  booking: BookingDetail;
  viewerRole: string;
  isCustomer: boolean;
  isProvider: boolean;
  isAdmin: boolean;
  locale: string;
  notice?: PaymentNotice | null;
  // True only when online checkout is configured (PayPal keys set).
  // In direct_quote mode no money moves on the site, so the pay button stays hidden.
  escrowPaymentsEnabled?: boolean;
}) {
  const router = useRouter();
  const [messageBody, setMessageBody] = useState("");
  const [quoteUsd, setQuoteUsd] = useState(String(Math.round(booking.amount_cents / 100) || 100));
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageBody.trim() || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: messageBody }),
      });
      if (!res.ok) {
        setError(res.status === 401 ? "Your session expired. Please log in again." : "Failed to send message.");
        return;
      }
      setMessageBody("");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const runAction = async (action: string, extra?: Record<string, unknown>) => {
    // Ref guard stops a double click from sending a second PATCH before the
    // disabled button renders. A second request would fail with 400 and hide success.
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, locale, ...extra }),
      });
      const data = (await res.json()) as { error?: string; paypalApproveUrl?: string };
      if (!res.ok) {
        setError(
          res.status === 401 ? "Your session expired. Please log in again." : data.error ?? "Action failed."
        );
        return;
      }
      if (data.paypalApproveUrl) {
        window.location.href = data.paypalApproveUrl;
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id, rating, comment }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save review.");
        return;
      }
      setComment("");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm lg:col-span-3 ${
            notice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : notice.tone === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {notice.message}
        </div>
      )}
      {/* Message Thread */}
      <div className="space-y-6 lg:col-span-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Message Thread</h2>
          <div className="mt-4 space-y-3">
            {booking.messages.map((m) => (
              <div key={m.id} className="rounded-xl bg-sand-50 p-3.5 text-sm">
                <div className="flex items-center justify-between text-xs text-ink-500">
                  <span className="font-semibold text-ink-800">
                    {m.sender_name ?? "User"} ({m.sender_role ?? viewerRole})
                  </span>
                  <span>{formatDate(m.created_at, locale)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-ink-800">{m.body}</p>
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} className="mt-4 flex gap-2">
            <Input
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder="Write a message..."
              disabled={busy}
            />
            <Button type="submit" disabled={busy}>
              <Send className="h-4 w-4" />
              Send
            </Button>
          </form>
        </Card>

        {/* Gated Review Form */}
        {isCustomer && booking.status === "completed" && !booking.has_review && booking.provider_id && (
          <Card className="border-emerald-200 bg-emerald-50/50 p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-emerald-900">
              <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
              Leave a Verified Review
            </h2>
            <form onSubmit={submitReview} className="mt-4 space-y-3">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`rounded-lg px-3 py-1 text-sm font-bold ${
                      n <= rating ? "bg-amber-400 text-ink-900" : "bg-white text-ink-400"
                    }`}
                  >
                    {n} ★
                  </button>
                ))}
              </div>
              <Textarea
                required
                minLength={10}
                rows={3}
                placeholder="How was your experience? Share details to help other expats in Medellín..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button type="submit" disabled={busy} variant="secondary">
                Publish Verified Review
              </Button>
            </form>
          </Card>
        )}
      </div>

      {/* Escrow & Controls */}
      <div className="space-y-4">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Escrow & Status</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant={booking.status === "completed" ? "emerald" : "amber"}>
              Status: {booking.status}
            </Badge>
            <Badge variant={booking.escrow_status === "held" ? "terracotta" : "neutral"}>
              Escrow: {booking.escrow_status}
            </Badge>
          </div>

          <div className="mt-4 space-y-1.5 rounded-xl bg-sand-100 p-3.5 text-xs">
            <div className="flex justify-between font-semibold text-ink-900">
              <span>Total</span>
              <span>{formatUsd(booking.amount_cents)}</span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>Platform fee ({booking.commission_rate_bps / 100}%)</span>
              <span>{formatUsd(booking.platform_fee_cents)}</span>
            </div>
            <div className="flex justify-between text-ink-700">
              <span>Provider payout</span>
              <span>{formatUsd(booking.provider_payout_cents)}</span>
            </div>
          </div>

          {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

          <div className="mt-4 space-y-2.5">
            {/* Provider sends quote */}
            {(isProvider || isAdmin) && booking.status === "requested" && (
              <div className="space-y-2 rounded-xl border border-sand-300 p-3">
                <label className="text-xs font-semibold text-ink-700">Send Fixed Quote (USD)</label>
                <Input
                  type="number"
                  min={5}
                  value={quoteUsd}
                  onChange={(e) => setQuoteUsd(e.target.value)}
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  className="w-full"
                  onClick={() => void runAction("send_quote", { quotedAmountUsd: Number(quoteUsd) })}
                >
                  Send Quote
                </Button>
              </div>
            )}

            {/* Customer pays escrow on quote (escrow/PayPal mode only) */}
            {escrowPaymentsEnabled &&
              (isCustomer || isAdmin) &&
              booking.escrow_status === "unpaid" &&
              booking.amount_cents > 0 &&
              booking.status !== "cancelled" && (
                <Button
                  type="button"
                  disabled={busy}
                  className="w-full"
                  onClick={() => void runAction("pay_escrow")}
                >
                  Pay & Hold in Escrow ({formatUsd(booking.amount_cents)})
                </Button>
              )}

            {/* Direct quote mode: no online payment */}
            {!escrowPaymentsEnabled &&
              (isCustomer || isAdmin) &&
              booking.escrow_status === "unpaid" &&
              booking.amount_cents > 0 &&
              booking.status !== "cancelled" && (
                <p className="rounded-xl bg-sand-100 p-3 text-xs text-ink-700">
                  Direct quote mode: no payment is taken on ColomBase. Agree the price with the
                  provider in this thread and pay them directly.
                </p>
              )}

            {/* Provider starts work */}
            {(isProvider || isAdmin) && booking.status === "confirmed" && (
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                className="w-full"
                onClick={() => void runAction("start_work")}
              >
                Mark In Progress
              </Button>
            )}

            {/* Customer confirms completion -> releases escrow */}
            {(isCustomer || isAdmin) &&
              booking.escrow_status === "held" &&
              booking.status !== "completed" && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  className="w-full"
                  onClick={() => void runAction("confirm_completion")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Completion & Release Escrow
                </Button>
              )}

            {/* Dispute */}
            {(isCustomer || isProvider) &&
              booking.escrow_status === "held" &&
              booking.status !== "disputed" && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="w-full text-red-700"
                  onClick={() => void runAction("open_dispute")}
                >
                  <ShieldAlert className="h-4 w-4" />
                  Open Dispute
                </Button>
              )}

            {/* Admin refund */}
            {isAdmin && booking.escrow_status === "held" && (
              <Button
                type="button"
                variant="danger"
                disabled={busy}
                className="w-full"
                onClick={() => void runAction("refund")}
              >
                Admin: Refund Escrow to Customer
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
