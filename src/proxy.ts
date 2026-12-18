import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionJwt } from "@/lib/auth/jwt";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  const payload = token ? await verifySessionJwt(token) : null;

  if (!payload) {
    const loginUrl = new URL("/auth/login", request.url);
    const targetPath = `${pathname}${search}`;
    if (targetPath && targetPath !== "/admin") {
      loginUrl.searchParams.set("redirectTo", targetPath);
    } else {
      loginUrl.searchParams.set("redirectTo", "/admin/dashboard/events");
    }

    const response = NextResponse.redirect(loginUrl);
    if (token) {
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
