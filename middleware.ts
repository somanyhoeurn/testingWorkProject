import { NextResponse, type NextRequest } from "next/server";

const TOKEN_COOKIE_KEY = "auth_token";
const EXPIRES_AT_COOKIE_KEY = "auth_expires_at";

function isExpired(expiresAtRaw: string | undefined) {
  const expiresAt = expiresAtRaw ? Number(expiresAtRaw) : NaN;
  if (!Number.isFinite(expiresAt)) return false;
  return Date.now() >= expiresAt;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token = req.cookies.get(TOKEN_COOKIE_KEY)?.value;
  const expiresAt = req.cookies.get(EXPIRES_AT_COOKIE_KEY)?.value;

  const hasToken = typeof token === "string" && token.length > 0;
  const expired = isExpired(expiresAt);

  const isPublic = pathname === "/login" || pathname === "/register";

  if (pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = hasToken && !expired ? "/customers" : "/login";
    return NextResponse.redirect(url);
  }

  if (isPublic) {
    if (hasToken && !expired) {
      const url = req.nextUrl.clone();
      url.pathname = "/customers";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const isProtected = pathname.startsWith("/dashboard") || pathname.startsWith("/customers");
  if (isProtected && (!hasToken || expired)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/dashboard/:path*", "/customers/:path*"],
};
