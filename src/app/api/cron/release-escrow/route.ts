import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import {
  isCronAuthorized,
  isCronConfigured,
  releaseDueEscrows,
  selectDueEscrows,
} from "@/lib/escrow/release";

export const runtime = "edge";

/** Preview: how many escrows are due (does not release anything). */
export async function GET(request: Request) {
  if (!(await authorize(request))) return unauthorized();
  const db = await ensureDatabaseReady();
  const due = await selectDueEscrows(db, new Date().toISOString(), 100);
  return NextResponse.json({ ok: true, due: due.length, bookingIds: due.map((b) => b.id) });
}

/** Run the sweep: release every held escrow past its auto_release_at. */
export async function POST(request: Request) {
  if (!(await authorize(request))) return unauthorized();
  const db = await ensureDatabaseReady();
  const result = await releaseDueEscrows(db);
  return NextResponse.json({
    ok: true,
    released: result.released,
    failed: result.failed,
  });
}

async function authorize(request: Request): Promise<boolean> {
  // Cron secret (Cloudflare Worker scheduled trigger, External Cron, or manual curl).
  if (await isCronAuthorized(request)) return true;
  // Admins can trigger a sweep from an authenticated session (local dev / ops).
  if (isCronConfigured()) return false;
  const user = await getCurrentUser();
  return user?.role === "admin";
}

function unauthorized(): NextResponse {
  if (!isCronConfigured()) {
    return NextResponse.json(
      { error: "Cron not configured. Set CRON_SECRET in Pages environment variables." },
      { status: 503 }
    );
  }
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
