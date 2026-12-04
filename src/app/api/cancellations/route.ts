import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { logAudit } from "@/lib/db/queries";
import { enforceApiRateLimit, isSameOriginRequest } from "@/lib/security/csrf";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

const cancelSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().max(160),
  bookingReference: z.string().min(3).max(80),
  reason: z.string().max(1000).optional(),
  protectedStatus: z.enum(["standard_14d", "senior_disabled_oleh_4m"]).default("standard_14d"),
});

/**
 * Israeli Consumer Protection Law §14ט online transaction cancellation request endpoint.
 */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceApiRateLimit(request, "cancellations", 10, 60_000)) {
    return NextResponse.json({ error: "Too many cancellation requests. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = cancelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cancellation details." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();
    const referenceId = generateId("cxl");
    await logAudit(null, "consumer.cancellation_request", "booking", parsed.data.bookingReference.trim(), {
      referenceId,
      email: parsed.data.email.trim().toLowerCase(),
      protectedStatus: parsed.data.protectedStatus,
    });

    return NextResponse.json({
      ok: true,
      referenceId,
      receivedAt: new Date().toISOString(),
      message: "Cancellation request registered. Confirmation details are recorded under your reference number.",
    });
  } catch {
    return NextResponse.json({ error: "Could not register cancellation request." }, { status: 500 });
  }
}
