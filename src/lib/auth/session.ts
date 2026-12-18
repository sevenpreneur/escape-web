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
 * Resolves and validates a JWT against the database (`public.users`).
 * Wrapped in React `cache()` to deduplicate lookups within a single server render.
 */
export const getUserFromJwtToken = cache(
  async (token: string): Promise<SessionUser | null> => {
    const payload = await verifySessionJwt(token);
    if (!payload) {
      return null;
    }

    const user = await prisma.users.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        full_name: true,
        avatar_url: true,
        role: true,
        is_active: true,
      },
    });

    if (!user || !user.is_active) {
      return null;
    }

    return user;
  }
);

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
