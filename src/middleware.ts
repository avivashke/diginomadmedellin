import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isValidLocale, type Locale } from "@/i18n/config";

const PUBLIC_FILE = /\.(.*)$/;
const PROTECTED_SEGMENTS = ["dashboard", "provider", "admin", "settings", "bookings"];

/**
 * Language for a first (locale-less) visit: the visitor's saved cb_lang
 * cookie wins; otherwise the best Accept-Language match; otherwise English.
 */
function detectLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get("cb_lang")?.value;
  if (cookie && isValidLocale(cookie)) return cookie;

  const header = request.headers.get("accept-language");
  if (header) {
    const ranked = header
      .split(",")
      .map((part) => {
        const [tag, ...params] = part.trim().split(";");
        const qParam = params.find((p) => p.trim().startsWith("q="));
        const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
        return { tag: tag.trim().toLowerCase(), q: Number.isNaN(q) ? 0 : q };
      })
      .sort((a, b) => b.q - a.q);
    for (const { tag } of ranked) {
      const primary = tag.split("-")[0];
      if (isValidLocale(primary)) return primary;
    }
  }
  return DEFAULT_LOCALE;
}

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
    url.pathname = `/${detectLocale(request)}${pathname === "/" ? "" : pathname}`;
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
