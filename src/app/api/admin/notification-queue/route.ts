import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureDatabaseReady } from "@/lib/db/client";
import type { NotificationQueueRow } from "@/lib/db/types";

export const runtime = "edge";

// Read-only, admin-only view of the dry-run notification queue.
// This route only reads rows. It has no POST/PATCH/DELETE handler and it never
// calls any mail or messaging service, so nothing can be sent from here.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = await ensureDatabaseReady();
  const rows = await db
    .prepare(
      `SELECT q.*, b.title AS booking_title, b.status AS booking_status,
              b.escrow_status AS booking_escrow_status
       FROM notification_queue q
       LEFT JOIN bookings b ON b.id = q.booking_id
       WHERE q.status = 'dry_run'
       ORDER BY q.created_at DESC
       LIMIT 100`
    )
    .all<NotificationQueueRow>();

  return NextResponse.json({ notifications: rows.results ?? [], readOnly: true });
}
