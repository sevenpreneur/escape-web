import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  verifyGoogleAccessToken,
  verifyGoogleAuthCode,
} from "@/lib/auth/google";
import {
  SESSION_DURATION_SECONDS,
  signSessionJwt,
} from "@/lib/auth/jwt";
import {
  createTRPCRouter,
  loggedInProcedure,
  publicProcedure,
} from "@/trpc/init";

export const authRouter = createTRPCRouter({
  login: publicProcedure
    .input(
      z
        .object({
          code: z.string().trim().min(1).optional(),
          accessToken: z.string().trim().min(1).optional(),
        })
        .refine((data) => Boolean(data.code || data.accessToken), {
          message: "Google credential is required.",
        })
    )
    .mutation(async ({ ctx, input }) => {
      const profile = input.code
        ? await verifyGoogleAuthCode(input.code)
        : await verifyGoogleAccessToken(input.accessToken!);

      if (!profile) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Kredensial Google tidak valid atau sudah kedaluwarsa.",
        });
      }

      const now = new Date();
      const existingUser = await ctx.prisma.users.findUnique({
        where: { email: profile.email },
      });

      let user = existingUser;

      if (!existingUser) {
        user = await ctx.prisma.users.create({
          data: {
            email: profile.email,
            full_name: profile.name,
            avatar_url: profile.picture,
            role: "user",
            is_active: true,
            last_login_at: now,
            updated_at: now,
          },
        });
      } else if (!existingUser.is_active) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Akun Anda sedang dinonaktifkan. Hubungi administrator.",
        });
      } else {
        const shouldRefreshName =
          existingUser.full_name.trim().toLowerCase() === existingUser.email ||
          existingUser.full_name.trim().length === 0;

        user = await ctx.prisma.users.update({
          where: { id: existingUser.id },
          data: {
            full_name: shouldRefreshName ? profile.name : existingUser.full_name,
            avatar_url: profile.picture ?? existingUser.avatar_url,
            last_login_at: now,
            updated_at: now,
          },
        });
      }

      const token = await signSessionJwt({
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.full_name,
      });

      const expiresAt = new Date(
        now.getTime() + SESSION_DURATION_SECONDS * 1000
      );

      await ctx.prisma.tokens.create({
        data: {
          user_id: user.id,
          token,
          is_active: true,
          expires_at: expiresAt,
        },
      });

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          avatar_url: user.avatar_url,
          role: user.role,
          is_active: user.is_active,
        },
      };
    }),

  checkSession: loggedInProcedure.query(({ ctx }) => {
    return {
      user: ctx.user,
    };
  }),

  logout: publicProcedure
    .input(
      z
        .object({
          token: z.string().trim().min(1).optional(),
        })
        .optional()
    )
    .mutation(async ({ ctx, input }) => {
      const targetToken = input?.token || ctx.token;
      if (targetToken) {
        await ctx.prisma.tokens.deleteMany({
          where: { token: targetToken },
        });
      }
      return { success: true };
    }),
});
