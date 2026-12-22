import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import { isPayPalConfigured } from "@/lib/payments";

export const runtime = "edge";

export async function GET() {
  try {
    const db = await ensureDatabaseReady();
    const [prov, cat, bnd] = await Promise.all([
      db.prepare("SELECT COUNT(*) as c FROM providers").first<{ c: number }>(),
      db.prepare("SELECT COUNT(*) as c FROM categories").first<{ c: number }>(),
      db.prepare("SELECT COUNT(*) as c FROM bundles").first<{ c: number }>(),
    ]);
    return NextResponse.json({
      ok: true,
      database: "cloudflare-d1",
      providers: prov?.c ?? 0,
      categories: cat?.c ?? 0,
      bundles: bnd?.c ?? 0,
      paymentsMode: isPayPalConfigured() ? "paypal" : "direct_quote",
      paypalConfigured: isPayPalConfigured(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 500 }
    );
  }
}
