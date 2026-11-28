import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";

const PUBLIC_FILE = /\.(.*)$/;
const PROTECTED_SEGMENTS = ["dashboard", "provider", "admin", "settings", "bookings"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];

  if (!firstSegment || !isValidLocale(firstSegment)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  const locale = firstSegment;
  const secondSegment = segments[1];

  // Fast edge redirect if session cookie is absent on protected routes
  if (secondSegment && PROTECTED_SEGMENTS.includes(secondSegment)) {
    const hasSession = Boolean(request.cookies.get("nomadhub_session")?.value);
    if (!hasSession) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = `/${locale}/auth/login`;
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
