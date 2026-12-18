import { initTRPC, TRPCError } from "@trpc/server";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db";

export async function createTRPCContext() {
  return { prisma };
}

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<TRPCContext>().create();

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

const enforceAdmin = t.middleware(async ({ ctx, next }) => {
  const { data } = await auth.getSession();
  const email = data?.user?.email;
  if (!email) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated." });
  }

  const adminUser = await ctx.prisma.admin_users.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!adminUser) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
  }

  return next({ ctx: { ...ctx, adminEmail: email } });
});

export const adminProcedure = t.procedure.use(enforceAdmin);
