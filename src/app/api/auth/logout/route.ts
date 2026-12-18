import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  revokeSessionToken,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authHeader = request.headers.get("authorization");
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : undefined;

  const token = cookieToken || bearerToken;
  if (token) {
    await revokeSessionToken(token).catch((err) => {
      console.error("Failed to revoke session token on logout:", err);
    });
  }

  const response = NextResponse.json({
    status: 200,
    message: "Logged out",
  });

  response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
  return response;
}
