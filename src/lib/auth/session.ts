import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  verifySessionJwt,
  type UserRole,
} from "./jwt";

export { SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS };

export interface SessionUser {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
}

export function getSessionCookieOptions(maxAge = SESSION_DURATION_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
}

export async function getSessionTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/**
 * Resolves and validates a JWT against `public.tokens` and `public.users`.
 * Wrapped in React `cache()` to deduplicate lookups within a single server render.
 */
export const getUserFromJwtToken = cache(
  async (token: string): Promise<SessionUser | null> => {
    const payload = await verifySessionJwt(token);
    if (!payload) {
      return null;
    }

    const tokenRecord = await prisma.tokens.findUnique({
      where: { token },
      select: {
        is_active: true,
        expires_at: true,
        user: {
          select: {
            id: true,
            email: true,
            full_name: true,
            avatar_url: true,
            role: true,
            is_active: true,
          },
        },
      },
    });

    if (
      !tokenRecord ||
      !tokenRecord.is_active ||
      tokenRecord.expires_at <= new Date() ||
      tokenRecord.user.id !== payload.sub ||
      !tokenRecord.user.is_active
    ) {
      return null;
    }

    return tokenRecord.user;
  }
);

export async function revokeSessionToken(token: string): Promise<void> {
  if (!token) return;
  await prisma.tokens.deleteMany({
    where: { token },
  });
}

export async function getCurrentSessionUser(): Promise<SessionUser | null> {
  const token = await getSessionTokenFromCookies();
  if (!token) {
    return null;
  }
  return getUserFromJwtToken(token);
}

/**
 * Only allow relative internal paths for post-login redirects to prevent open redirects.
 */
export function isValidRedirectUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\");
}
