"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import type { Locale } from "@/i18n/config";

export const runtime = "edge";

export default function CancelTransactionPage() {
  const params = useParams<{ locale: string }>();
  const locale = (params?.locale ?? "en") as Locale;
  const isHe = locale === "he";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [bookingReference, setBookingReference] = useState("");
  const [protectedStatus, setProtectedStatus] = useState<"standard_14d" | "senior_disabled_oleh_4m">("standard_14d");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<{ referenceId: string; receivedAt: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/cancellations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, bookingReference, protectedStatus, reason }),
      });
      const data = (await res.json()) as { ok?: boolean; referenceId?: string; receivedAt?: string; error?: string };
      if (!res.ok || !data.referenceId) {
        setError(data.error ?? "Cancellation submission failed.");
        return;
      }
      setConfirmation({ referenceId: data.referenceId, receivedAt: data.receivedAt ?? new Date().toISOString() });
    } catch {
      setError("Network error while submitting cancellation request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page max-w-2xl py-12" dir={isHe ? "rtl" : "ltr"}>
      <h1 className="font-display text-3xl font-bold text-ink-900">
        {isHe ? "ביטול עסקה מקוון (סעיף 14ט לחוק הגנת הצרכן)" : "Online Transaction Cancellation (§14ט)"}
      </h1>
      <p className="mt-2 text-sm text-ink-700">
        {isHe
          ? "באפשרותך להגיש בקשה מקוונת לביטול עסקה בהתאם לסעיפים 14ג–14ה ו-14ג1 (תקופת ביטול של 14 ימים, או 4 חודשים לאזרח ותיק 65+, אדם עם מוגבלות או עולה חדש). ניתן לפנות גם ל-avivashke95@gmail.com."
          : "Submit an online cancellation notice under Israeli Consumer Protection Law §§14ג–14ה and §14ג1 (14-day window, or 4 months for seniors 65+, persons with disabilities, and new immigrants)."}
      </p>

      <Card className="mt-6 p-6">
        {confirmation ? (
          <div role="status" className="space-y-2 rounded-xl border border-emerald-700 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-bold">
              {isHe ? "הודעת ביטול העסקה נקלטה בהצלחה!" : "Cancellation notice registered!"}
            </p>
            <p>
              {isHe ? "מספר אסמכתא:" : "Confirmation Reference:"} <code>{confirmation.referenceId}</code>
            </p>
            <p className="text-xs">{confirmation.receivedAt}</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="cxl-name" className="mb-1 block text-xs font-semibold text-ink-700">
                {isHe ? "שם מלא" : "Full Name"}
              </label>
              <Input id="cxl-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>

            <div>
              <label htmlFor="cxl-email" className="mb-1 block text-xs font-semibold text-ink-700">
                {isHe ? 'כתובת דוא"ל של ההזמנה' : "Booking Email"}
              </label>
              <Input id="cxl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div>
              <label htmlFor="cxl-ref" className="mb-1 block text-xs font-semibold text-ink-700">
                {isHe ? "מספר הזמנה / מזהה עסקה" : "Booking Reference ID"}
              </label>
              <Input id="cxl-ref" required placeholder="bk_..." value={bookingReference} onChange={(e) => setBookingReference(e.target.value)} />
            </div>

            <div>
              <label htmlFor="cxl-elig" className="mb-1 block text-xs font-semibold text-ink-700">
                {isHe ? "זכאות ביטול" : "Cancellation Eligibility"}
              </label>
              <Select
                id="cxl-elig"
                value={protectedStatus}
                onChange={(e) => setProtectedStatus(e.target.value as "standard_14d" | "senior_disabled_oleh_4m")}
              >
                <option value="standard_14d">
                  {isHe ? "רגיל — עד 14 ימים (סעיף 14ג)" : "Standard — within 14 days (§14ג)"}
                </option>
                <option value="senior_disabled_oleh_4m">
                  {isHe ? "אזרח ותיק (65+), אדם עם מוגבלות או עולה חדש — עד 4 חודשים (סעיף 14ג1)" : "Senior 65+, Disability or New Immigrant — within 4 months (§14ג1)"}
                </option>
              </Select>
            </div>

            <div>
              <label htmlFor="cxl-reason" className="mb-1 block text-xs font-semibold text-ink-700">
                {isHe ? "הערות נוספות (אופציונלי)" : "Additional Notes (optional)"}
              </label>
              <Textarea id="cxl-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading
                ? (isHe ? "שולח בקשה..." : "Submitting...")
                : (isHe ? "שליחת הודעת ביטול עסקה" : "Submit Cancellation Notice")}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
