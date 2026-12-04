import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/security/csrf";

export const runtime = "edge";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
