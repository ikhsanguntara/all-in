import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/guide",
  "/settings",
  "/users",
  "/params",
  "/audit-logs",
  "/catalog",
  "/inventory",
  "/projects",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/guide/:path*",
    "/settings/:path*",
    "/users/:path*",
    "/params/:path*",
    "/audit-logs/:path*",
    "/catalog/:path*",
    "/inventory/:path*",
    "/projects/:path*",
  ],
};
