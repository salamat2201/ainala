import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const { pathname } = request.nextUrl;

  // Protected routes pattern
  const protectedRoutes = ["/account"];

  // Auth routes pattern
  const authRoutes = ["/auth/login", "/auth/sign-up", "/auth/verify-email"];

  // Check if the route is protected
  const isProtectedRoute = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // Check if the route is auth route
  const isAuthRoute = authRoutes.some((route) => pathname === route);

  // If trying to access protected route without token, redirect to login
  if (isProtectedRoute && !token) {
    const url = new URL("/auth/login", request.url);
    url.searchParams.set("callbackUrl", encodeURI(pathname));
    return NextResponse.redirect(url);
  }

  // If trying to access auth route with token, redirect to account
  if (isAuthRoute && token) {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/account/:path*",
    "/auth/login",
    "/auth/sign-up",
    "/auth/verify-email",
  ],
};
