import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/config/auth";

const protectedPaths = [
  "/today",
  "/bible",
  "/plans",
  "/journal",
  "/memory",
  "/journey",
  "/progress",
  "/library",
  "/discover",
  "/community",
  "/notifications",
  "/profile",
  "/settings",
  "/more",
  "/search",
  "/admin",
];

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const protectedRoute = protectedPaths.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  if (protectedRoute && !request.cookies.get(SESSION_COOKIE_NAME)?.value) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand|figures).*)"],
};
