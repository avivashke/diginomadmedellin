import Link from "next/link";
import { ensureDatabaseReady } from "@/lib/db/client";
import { requireRole } from "@/lib/auth/session";
import { getCommissionRateBps, listBundles, listCategories } from "@/lib/db/queries";
import type {
  BookingRow,
  LeadInquiryRow,
  NotificationQueueRow,
  ProviderDocumentRow,
  ProviderRow,
} from "@/lib/db/types";
import { AdminDashboardClient, type AdminProviderItem } from "@/components/admin/AdminDashboardClient";
import { Badge, Card } from "@/components/ui/primitives";
import { formatDate, formatUsd } from "@/lib/utils";

export const runtime = "edge";

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRole(["admin"], locale);
  const db = await ensureDatabaseReady();

  const [
    providersRes,
    docsRes,
    bookingsRes,
    leadsRes,
    notificationsRes,
    usersCount,
    bundles,
    categories,
    rateBps,
    auditRes,
  ] = await Promise.all([
    db
      .prepare(
        "SELECT * FROM providers ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, created_at DESC"
      )
      .all<ProviderRow>(),
    db.prepare("SELECT * FROM provider_documents ORDER BY uploaded_at DESC").all<ProviderDocumentRow>(),
    db
      .prepare(
        `SELECT b.*, cu.full_name AS customer_name, p.display_name AS provider_name
         FROM bookings b
         JOIN profiles cu ON cu.id = b.customer_id
         LEFT JOIN providers p ON p.id = b.provider_id
         ORDER BY b.created_at DESC
         LIMIT 25`
      )
      .all<BookingRow & { customer_name: string; provider_name: string | null }>(),
    db
      .prepare(
        `SELECT l.*, p.display_name AS provider_name
         FROM lead_inquiries l
         LEFT JOIN providers p ON p.id = l.provider_id
         ORDER BY l.created_at DESC
         LIMIT 50`
      )
      .all<LeadInquiryRow>(),
    db
      .prepare(
        `SELECT q.*, b.title AS booking_title, b.status AS booking_status,
                b.escrow_status AS booking_escrow_status
         FROM notification_queue q
         LEFT JOIN bookings b ON b.id = q.booking_id
         WHERE q.status = 'dry_run'
         ORDER BY q.created_at DESC
         LIMIT 50`
      )
      .all<NotificationQueueRow>(),
    db.prepare("SELECT COUNT(*) as c FROM profiles WHERE deleted_at IS NULL").first<{ c: number }>(),
    listBundles(false),
    listCategories(),
    getCommissionRateBps(),
    db
      .prepare("SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 15")
      .all<{ id: string; action: string; entity_type: string; entity_id: string | null; created_at: string }>(),
  ]);

  const docsByProvider = new Map<string, ProviderDocumentRow[]>();
  for (const d of docsRes.results ?? []) {
    const arr = docsByProvider.get(d.provider_id) ?? [];
    arr.push(d);
    docsByProvider.set(d.provider_id, arr);
  }

  const adminProviders: AdminProviderItem[] = (providersRes.results ?? []).map((p) => ({
    ...p,
    documents: docsByProvider.get(p.id) ?? [],
  }));

  const bookings = bookingsRes.results ?? [];
  const leads = leadsRes.results ?? [];
  const dryRunNotifications = notificationsRes.results ?? [];
  const gmvCents = bookings
    .filter((b) => b.escrow_status === "held" || b.escrow_status === "released")
    .reduce((sum, b) => sum + b.amount_cents, 0);
  const revenueCents = bookings
    .filter((b) => b.escrow_status === "held" || b.escrow_status === "released")
    .reduce((sum, b) => sum + b.platform_fee_cents, 0);
  const escrowHeldCents = bookings
    .filter((b) => b.escrow_status === "held")
    .reduce((sum, b) => sum + b.amount_cents, 0);
  const pendingCount = adminProviders.filter((p) => p.status === "pending").length;

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="emerald">Admin Control Center · Cloudflare D1</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-900">ColomBase Admin</h1>
        </div>
        {pendingCount > 0 && (
          <Badge variant="amber">{pendingCount} Provider Application(s) Pending Review</Badge>
        )}
      </div>

      {/* Analytics KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="text-xs text-ink-500">Total Users</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{usersCount?.c ?? 0}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-ink-500">GMV (Captured + Released)</div>
          <div className="mt-1 text-2xl font-bold text-emerald-900">{formatUsd(gmvCents)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-ink-500">Platform Revenue ({rateBps / 100}%)</div>
          <div className="mt-1 text-2xl font-bold text-terracotta-600">{formatUsd(revenueCents)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-ink-500">Currently Held in Escrow</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{formatUsd(escrowHeldCents)}</div>
        </Card>
      </div>

      <div className="mt-8">
        <AdminDashboardClient
          providers={adminProviders}
          bundles={bundles}
          categories={categories}
          commissionPercent={rateBps / 100}
        />
      </div>

      {/* Bookings Overview */}
      <Card className="mt-8 p-6">
        <h2 className="font-display text-xl font-bold text-ink-900">
          Recent Bookings & Disputes ({bookings.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead>
              <tr className="border-b border-sand-200 text-ink-500">
                <th className="py-2 text-start">Booking</th>
                <th className="py-2 text-start">Customer</th>
                <th className="py-2 text-start">Provider</th>
                <th className="py-2 text-start">Amount</th>
                <th className="py-2 text-start">Status</th>
                <th className="py-2 text-start">Escrow</th>
                <th className="py-2 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 font-medium text-ink-900">{b.title}</td>
                  <td className="py-2.5 text-ink-600">{b.customer_name}</td>
                  <td className="py-2.5 text-ink-600">{b.provider_name ?? "Concierge"}</td>
                  <td className="py-2.5 font-semibold text-emerald-900">{formatUsd(b.amount_cents)}</td>
                  <td className="py-2.5">{b.status}</td>
                  <td className="py-2.5">{b.escrow_status}</td>
                  <td className="py-2.5 text-end">
                    <Link href={`/${locale}/bookings/${b.id}`} className="font-semibold text-terracotta-600 hover:underline">
                      Inspect →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Lead Inquiries Inbox */}
      <Card className="mt-8 p-6">
        <h2 className="font-display text-xl font-bold text-ink-900">
          Lead Inquiries Inbox ({leads.length})
        </h2>
        {leads.length === 0 ? (
          <p className="mt-3 text-xs text-ink-500">No guest lead inquiries yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-sand-200 text-ink-500">
                  <th className="py-2 text-start">Request</th>
                  <th className="py-2 text-start">Contact</th>
                  <th className="py-2 text-start">Provider</th>
                  <th className="py-2 text-start">Status</th>
                  <th className="py-2 text-end">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td className="py-2.5 font-medium text-ink-900">
                      <div>{lead.title}</div>
                      <div className="line-clamp-1 font-normal text-ink-500">{lead.notes}</div>
                    </td>
                    <td className="py-2.5 text-ink-600">
                      <div>{lead.full_name}</div>
                      <div className="text-ink-400">
                        {lead.email}
                        {lead.whatsapp_phone ? ` · ${lead.whatsapp_phone}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 text-ink-600">{lead.provider_name ?? "Concierge"}</td>
                    <td className="py-2.5">{lead.status}</td>
                    <td className="py-2.5 text-end text-ink-400">{formatDate(lead.created_at, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Dry-Run Notification Queue (read-only) */}
      <Card className="mt-8 p-6" data-testid="dry-run-queue">
        <h2 className="font-display text-xl font-bold text-ink-900">
          Dry-Run Notification Queue ({dryRunNotifications.length})
        </h2>
        <p className="mt-2 text-xs text-ink-500">
          Read-only. These messages were rendered and saved, but not sent. No email or WhatsApp message goes out from this page.
        </p>
        {dryRunNotifications.length === 0 ? (
          <p className="mt-3 text-xs text-ink-500">No dry-run notifications yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-sand-200 text-ink-500">
                  <th className="py-2 text-start">Subject</th>
                  <th className="py-2 text-start">Booking</th>
                  <th className="py-2 text-start">Recipient</th>
                  <th className="py-2 text-start">Status</th>
                  <th className="py-2 text-end">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {dryRunNotifications.map((n) => (
                  <tr key={n.id}>
                    <td className="py-2.5 font-medium text-ink-900">
                      <div>{n.subject}</div>
                      <div className="text-ink-400">{n.template_key}</div>
                    </td>
                    <td className="py-2.5 text-ink-600">
                      <Link href={`/${locale}/bookings/${n.booking_id}`} className="font-semibold text-terracotta-600 hover:underline">
                        {n.booking_title ?? n.booking_id}
                      </Link>
                      <div className="text-ink-400">
                        {n.booking_status ?? "unknown"} / {n.booking_escrow_status ?? "unknown"}
                      </div>
                    </td>
                    <td className="py-2.5 text-ink-600">
                      <div>{n.recipient_role}</div>
                      <div className="text-ink-400">{n.recipient_email ?? "No email"}</div>
                    </td>
                    <td className="py-2.5">{n.status}</td>
                    <td className="py-2.5 text-end text-ink-400">{formatDate(n.created_at, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Audit Log */}
      <Card className="mt-8 p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Audit Log</h2>
        <div className="mt-3 space-y-1.5 text-xs text-ink-600">
          {(auditRes.results ?? []).map((a) => (
            <div key={a.id} className="flex justify-between rounded-lg bg-sand-50 px-3 py-1.5">
              <span>
                <strong>{a.action}</strong> ({a.entity_type} {a.entity_id ?? ""})
              </span>
              <span className="text-ink-400">{formatDate(a.created_at, locale)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
