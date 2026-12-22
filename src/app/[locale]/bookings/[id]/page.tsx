import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getBookingDetail } from "@/lib/db/queries";
import { BookingActionsClient } from "@/components/bookings/BookingActionsClient";
import { paymentNotice } from "@/lib/utils";
import { isQuoteCheckoutEnabled } from "@/lib/payments";

export const runtime = "edge";

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, id } = await params;
  const sp = await searchParams;
  const noticeCode = typeof sp.payment === "string" ? sp.payment : sp.paid ? "paid" : null;
  const notice = paymentNotice(noticeCode);
  const user = await requireUser(locale);
  const booking = await getBookingDetail(id);

  if (!booking) notFound();

  const isCustomer = booking.customer_id === user.id;
  const isProvider = booking.provider_user_id === user.id;
  const isAdmin = user.role === "admin";

  if (!isCustomer && !isProvider && !isAdmin) {
    redirect(`/${locale}/dashboard`);
  }

  return (
    <div className="container-page py-10">
      <div className="mb-4 text-xs text-ink-500">
        <Link
          href={isAdmin ? `/${locale}/admin` : isProvider ? `/${locale}/provider` : `/${locale}/dashboard`}
          className="hover:underline"
        >
          ← Back to Portal
        </Link>
      </div>

      <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">{booking.title}</h1>
      <p className="mt-1 text-sm text-ink-500">
        Customer: {booking.customer_name} · Provider: {booking.provider_name ?? "ColomBase Concierge"}
        {booking.preferred_date ? ` · Preferred date: ${booking.preferred_date}` : ""}
      </p>

      <div className="mt-6">
        <BookingActionsClient
          booking={booking}
          viewerRole={user.role}
          isCustomer={isCustomer}
          isProvider={isProvider}
          isAdmin={isAdmin}
          locale={locale}
          notice={notice}
          escrowPaymentsEnabled={isQuoteCheckoutEnabled()}
        />
      </div>
    </div>
  );
}
