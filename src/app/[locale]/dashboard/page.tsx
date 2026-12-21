import Link from "next/link";
import { ensureDatabaseReady } from "@/lib/db/client";
import { requireUser } from "@/lib/auth/session";
import { Badge, Card } from "@/components/ui/primitives";
import { formatDate, formatUsd, paymentNotice } from "@/lib/utils";
import type { BookingRow } from "@/lib/db/types";

export const runtime = "edge";

interface CustomerBookingRow extends BookingRow {
  provider_name: string | null;
}

export default async function CustomerDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const notice = paymentNotice(typeof sp.payment === "string" ? sp.payment : null);
  const user = await requireUser(locale);
  const db = await ensureDatabaseReady();

  const [bookingsRes, paymentsRes] = await Promise.all([
    db
      .prepare(
        `SELECT b.*, p.display_name AS provider_name
         FROM bookings b
         LEFT JOIN providers p ON p.id = b.provider_id
         WHERE b.customer_id = ?
         ORDER BY b.created_at DESC`
      )
      .bind(user.id)
      .all<CustomerBookingRow>(),
    db
      .prepare(
        `SELECT pay.*, b.title AS booking_title
         FROM payments pay
         JOIN bookings b ON b.id = pay.booking_id
         WHERE b.customer_id = ?
         ORDER BY pay.created_at DESC`
      )
      .bind(user.id)
      .all<{
        id: string;
        booking_id: string;
        booking_title: string;
        provider_name: string;
        amount_cents: number;
        status: string;
        created_at: string;
      }>(),
  ]);

  const bookings = bookingsRes.results ?? [];
  const payments = paymentsRes.results ?? [];

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900">
            Welcome, {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Track your bookings, quote requests, escrow status, and messages.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/${locale}/providers`}
            className="rounded-xl bg-terracotta-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-terracotta-600"
          >
            Find a Provider
          </Link>
          <Link
            href={`/${locale}/bundles`}
            className="rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink-800 hover:bg-sand-100"
          >
            Relocation Bundles
          </Link>
        </div>
      </div>

      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {notice.message}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h2 className="font-display text-xl font-bold text-ink-900">
            Your Bookings & Quote Requests ({bookings.length})
          </h2>
          {bookings.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-500">
              You have no bookings yet. Browse verified Medellín providers to get started.
            </Card>
          ) : (
            bookings.map((b) => (
              <Card key={b.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-ink-900">{b.title}</h3>
                      <Badge variant={b.status === "completed" ? "emerald" : b.status === "disputed" ? "red" : "amber"}>
                        {b.status}
                      </Badge>
                      <Badge variant={b.escrow_status === "held" ? "terracotta" : "neutral"}>
                        Escrow: {b.escrow_status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      Provider: {b.provider_name ?? "ColomBase Concierge"} · Created {formatDate(b.created_at, locale)}
                    </p>
                  </div>
                  <div className="text-end">
                    <div className="text-base font-bold text-emerald-900">{formatUsd(b.amount_cents)}</div>
                    <Link
                      href={`/${locale}/bookings/${b.id}`}
                      className="mt-1 inline-block text-xs font-semibold text-terracotta-600 hover:underline"
                    >
                      Open Thread & Escrow →
                    </Link>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-ink-900">Payment History</h2>
          <Card className="p-5">
            {payments.length === 0 ? (
              <p className="text-sm text-ink-500">No payments captured yet.</p>
            ) : (
              <div className="divide-y divide-sand-200">
                {payments.map((p) => (
                  <div key={p.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-ink-900">{formatUsd(p.amount_cents)}</span>
                      <Badge variant={p.status === "released" ? "emerald" : "amber"}>{p.status}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-500">{p.booking_title}</p>
                    <p className="text-[11px] text-ink-400">
                      {p.provider_name.toUpperCase()} · {formatDate(p.created_at, locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
