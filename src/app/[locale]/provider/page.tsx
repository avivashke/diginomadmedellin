import Link from "next/link";
import { redirect } from "next/navigation";
import { ensureDatabaseReady } from "@/lib/db/client";
import { requireRole } from "@/lib/auth/session";
import type { BookingRow, ProviderRow, ServiceRow } from "@/lib/db/types";
import { Badge, Card } from "@/components/ui/primitives";
import { ProviderDashboardClient } from "@/components/provider/ProviderDashboardClient";
import { formatDate, formatUsd } from "@/lib/utils";

export const runtime = "edge";

export default async function ProviderDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireRole(["provider", "admin"], locale);
  const db = await ensureDatabaseReady();

  const provider = await db
    .prepare("SELECT * FROM providers WHERE user_id = ?")
    .bind(user.id)
    .first<ProviderRow>();

  if (!provider) {
    redirect(`/${locale}/provider/onboarding`);
  }

  const [servicesRes, bookingsRes, payoutsRes] = await Promise.all([
    db
      .prepare("SELECT * FROM services WHERE provider_id = ? AND active = 1 ORDER BY price_cents ASC")
      .bind(provider.id)
      .all<ServiceRow>(),
    db
      .prepare(
        `SELECT b.*, cu.full_name AS customer_name
         FROM bookings b
         JOIN profiles cu ON cu.id = b.customer_id
         WHERE b.provider_id = ?
         ORDER BY b.created_at DESC`
      )
      .bind(provider.id)
      .all<BookingRow & { customer_name: string }>(),
    db
      .prepare("SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payouts WHERE provider_id = ? AND status = 'paid'")
      .bind(provider.id)
      .first<{ total: number }>(),
  ]);

  const bookings = bookingsRes.results ?? [];
  const heldEscrowCents = bookings
    .filter((b) => b.escrow_status === "held")
    .reduce((acc, b) => acc + b.provider_payout_cents, 0);

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl font-bold text-ink-900">{provider.display_name}</h1>
            <Badge
              variant={
                provider.status === "approved"
                  ? "emerald"
                  : provider.status === "suspended"
                    ? "red"
                    : "amber"
              }
            >
              {provider.status.toUpperCase()}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-500">
            Manage your Medellín services, incoming requests, and payouts.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/${locale}/providers/${provider.slug}`}
            className="rounded-xl border border-sand-300 bg-white px-4 py-2 text-xs font-semibold text-ink-800 hover:bg-sand-100"
          >
            View Public Profile
          </Link>
          <Link
            href={`/${locale}/provider/onboarding`}
            className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            Upload Documents
          </Link>
        </div>
      </div>

      {provider.status === "pending" && (
        <Card className="mt-6 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Your provider application is currently <strong>pending admin review</strong>. Once approved, your profile will appear in public Medellín search results.
        </Card>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="text-xs text-ink-500">Paid Out Earnings</div>
          <div className="mt-1 text-2xl font-bold text-emerald-900">
            {formatUsd(payoutsRes?.total ?? 0)}
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-ink-500">Held in Escrow (Pending Completion)</div>
          <div className="mt-1 text-2xl font-bold text-terracotta-600">{formatUsd(heldEscrowCents)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-ink-500">Total Bookings & Quotes</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{bookings.length}</div>
        </Card>
      </div>

      {/* Incoming Bookings */}
      <div className="mt-8">
        <h2 className="font-display text-xl font-bold text-ink-900">Incoming Requests & Bookings</h2>
        <div className="mt-3 space-y-3">
          {bookings.length === 0 ? (
            <Card className="p-6 text-sm text-ink-500">No booking requests yet.</Card>
          ) : (
            bookings.map((b) => (
              <Card key={b.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-900">{b.title}</span>
                    <Badge variant={b.status === "completed" ? "emerald" : "amber"}>{b.status}</Badge>
                    <Badge variant="neutral">Escrow: {b.escrow_status}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Customer: {b.customer_name} · {formatDate(b.created_at, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-end text-sm font-bold text-emerald-900">
                    {formatUsd(b.provider_payout_cents)} net
                  </div>
                  <Link
                    href={`/${locale}/bookings/${b.id}`}
                    className="rounded-xl bg-terracotta-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-terracotta-600"
                  >
                    Manage →
                  </Link>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      <div className="mt-8">
        <ProviderDashboardClient provider={provider} services={servicesRes.results ?? []} />
      </div>
    </div>
  );
}
