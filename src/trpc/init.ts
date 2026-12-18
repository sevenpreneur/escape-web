import { initTRPC, TRPCError } from "@trpc/server";
import { headers } from "next/headers";
import {
  getSessionTokenFromCookies,
  getUserFromJwtToken,
  type SessionUser,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export interface CreateTRPCContextOptions {
  req?: Request;
}

function extractBearerToken(authorization: string | null): string | null {
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return null;
  }
  const token = authorization.slice(7).trim();
  return token.length > 0 ? token : null;
}

async function resolveAuthToken(req?: Request): Promise<string | null> {
  if (req) {
    const bearer = extractBearerToken(req.headers.get("authorization"));
    if (bearer) return bearer;
  } else {
    try {
      const requestHeaders = await headers();
      const bearer = extractBearerToken(requestHeaders.get("authorization"));
      if (bearer) return bearer;
    } catch {
      // Called outside a request header scope
    }
  }

  try {
    return await getSessionTokenFromCookies();
  } catch {
    return null;
  }
}

export async function createTRPCContext(opts?: CreateTRPCContextOptions) {
  const token = await resolveAuthToken(opts?.req);
  const user: SessionUser | null = token
    ? await getUserFromJwtToken(token)
    : null;

  return { prisma, user, token };
}

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<TRPCContext>().create();

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

const enforceLoggedIn = t.middleware(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Not authenticated.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

const enforceAdmin = t.middleware(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Not authenticated.",
    });
  }

  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
      adminEmail: ctx.user.email,
    },
  });
});

export const loggedInProcedure = t.procedure.use(enforceLoggedIn);
export const adminProcedure = t.procedure.use(enforceAdmin);
