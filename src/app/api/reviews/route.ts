import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { generateId } from "@/lib/utils";
import { logAudit } from "@/lib/db/queries";

export const runtime = "edge";

const reviewSchema = z.object({
  bookingId: z.string().min(2),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(10).max(1200),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  const booking = await db
    .prepare("SELECT * FROM bookings WHERE id = ? AND customer_id = ?")
    .bind(parsed.data.bookingId, user.id)
    .first<{ id: string; provider_id: string | null; status: string }>();

  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status !== "completed") {
    return NextResponse.json({ error: "Reviews can only be submitted after a completed booking." }, { status: 400 });
  }
  if (!booking.provider_id) {
    return NextResponse.json({ error: "This booking has no assigned provider." }, { status: 400 });
  }

  const existing = await db
    .prepare("SELECT id FROM reviews WHERE booking_id = ?")
    .bind(booking.id)
    .first();
  if (existing) {
    return NextResponse.json({ error: "You have already reviewed this booking." }, { status: 409 });
  }

  const reviewId = generateId("rev");
  await db
    .prepare(
      "INSERT INTO reviews (id, booking_id, customer_id, provider_id, rating, comment) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .bind(reviewId, booking.id, user.id, booking.provider_id, parsed.data.rating, parsed.data.comment.trim())
    .run();

  const stats = await db
    .prepare("SELECT AVG(rating) as avg_r, COUNT(*) as cnt FROM reviews WHERE provider_id = ?")
    .bind(booking.provider_id)
    .first<{ avg_r: number; cnt: number }>();

  if (stats) {
    await db
      .prepare("UPDATE providers SET rating_avg = ?, review_count = ? WHERE id = ?")
      .bind(Math.round(stats.avg_r * 10) / 10, stats.cnt, booking.provider_id)
      .run();
  }

  await logAudit(user.id, "review.create", "review", reviewId, {
    providerId: booking.provider_id,
    rating: parsed.data.rating,
  });

  return NextResponse.json({ ok: true, reviewId });
}
