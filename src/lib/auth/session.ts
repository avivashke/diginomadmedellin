import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ensureDatabaseReady, getEnvVar } from "@/lib/db/client";
import type { ProfileRow, UserRole } from "@/lib/db/types";
import { signSessionToken, verifySessionToken, type SessionPayload } from "./crypto";

export const SESSION_COOKIE_NAME = "nomadhub_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// Fixed dev-only fallback so sessions survive across edge route modules in `next dev`.
// Production refuses to start without a real SESSION_SECRET (see getSessionSecret).
const DEV_FALLBACK_SECRET = "colombase-local-development-only-session-secret";

function getSessionSecret(): string {
  const configured = getEnvVar("SESSION_SECRET");
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET environment variable must be configured in production.");
  }
  return DEV_FALLBACK_SECRET;
}

export async function createSessionCookie(profile: ProfileRow): Promise<void> {
  const payload: SessionPayload = {
    sub: profile.id,
    role: profile.role,
    email: profile.email,
    name: profile.full_name,
    lang: profile.preferred_language,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const token = await signSessionToken(payload, getSessionSecret());
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<ProfileRow | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token, getSessionSecret());
  if (!payload) return null;

  const db = await ensureDatabaseReady();
  const profile = await db
    .prepare("SELECT * FROM profiles WHERE id = ? AND deleted_at IS NULL")
    .bind(payload.sub)
    .first<ProfileRow>();

  return profile ?? null;
}

export function roleHomePath(role: UserRole, locale = "en"): string {
  if (role === "admin") return `/${locale}/admin`;
  if (role === "provider") return `/${locale}/provider`;
  return `/${locale}/dashboard`;
}

export async function requireUser(locale = "en"): Promise<ProfileRow> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/${locale}/auth/login`);
  }
  return user;
}

export async function requireRole(allowed: UserRole[], locale = "en"): Promise<ProfileRow> {
  const user = await requireUser(locale);
  if (!allowed.includes(user.role)) {
    redirect(roleHomePath(user.role, locale));
  }
  return user;
}
