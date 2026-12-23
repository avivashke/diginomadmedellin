import { NextResponse } from "next/server";
import { getEnvVar } from "@/lib/db/client";
import { ensureDatabaseReady } from "@/lib/db/client";
import { createSessionCookie, roleHomePath } from "@/lib/auth/session";
import { logAudit } from "@/lib/db/queries";
import { generateId } from "@/lib/utils";
import type { ProfileRow } from "@/lib/db/types";
import { OAuth2Client } from "google-auth-library";

export const runtime = "edge";

/** Verify Google ID token and match/create user by email. */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { credential } = body;

    if (typeof credential !== "string" || credential.length === 0) {
      return NextResponse.json(
        { error: "Missing Google credential" },
        { status: 400 }
      );
    }

    const clientId = getEnvVar("GOOGLE_CLIENT_ID");
    if (!clientId) {
      return NextResponse.json(
        { error: "Google not configured on server" },
        { status: 503 }
      );
    }

    // Verify the ID token using Google's OAuth2 client
    const googleClient = new OAuth2Client(clientId);

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return NextResponse.json(
        { error: "Invalid ID token payload" },
        { status: 400 }
      );
    }

    // Verify required claims
    const email = (payload.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json(
        { error: "No email in ID token" },
        { status: 400 }
      );
    }

    if (!payload.email_verified) {
      return NextResponse.json(
        { error: "Google email not verified" },
        { status: 400 }
      );
    }

    // Match or create user by email (no silent merging of distinct accounts)
    const db = await ensureDatabaseReady();
    let profile = await db
      .prepare("SELECT * FROM profiles WHERE email = ? AND deleted_at IS NULL")
      .bind(email)
      .first<ProfileRow>();

    let created = false;
    if (!profile) {
      const userId = generateId("usr");
      const fullName = (payload.name ?? email.split("@")[0]).slice(0, 100);
      await db.prepare(
        `INSERT INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified)
         VALUES (?, ?, ?, 'customer', ?, ?, 1)`
      )
        .bind(userId, email, `google-oauth:${Math.random().toString(36).substring(2, 18)}`, fullName)
        .run();

      profile = await db.prepare("SELECT * FROM profiles WHERE id = ?").bind(userId).first<ProfileRow>();
      created = true;
    }

    if (!profile) {
      return NextResponse.json(
        { error: "Failed to find or create user" },
        { status: 500 }
      );
    }

    await createSessionCookie(profile);
    await logAudit(profile.id, created ? "auth.signup" : "auth.login", "profile", profile.id, {
      via: "google_id_token",
    });

    return NextResponse.json({
      ok: true,
      role: profile.role,
      redirectTo: roleHomePath(profile.role, "en"),
    });
  } catch (err: any) {
    console.error("GIS callback error:", err);
    return NextResponse.json(
      { error: "Google sign-in failed", details: err.message },
      { status: 500 }
    );
  }
}