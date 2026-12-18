import { getFeaturedEvent, serializeEvent } from "@/lib/queries";
import { adminProcedure, publicProcedure } from "@/trpc/init";
import { eventIdSchema } from "./schema.event";

export const readEvent = {
  event: adminProcedure.input(eventIdSchema).query(async ({ ctx, input }) => {
    const row = await ctx.prisma.events.findUnique({ where: { id: input.id } });
    return row ? serializeEvent(row) : null;
  }),
  featuredEvent: publicProcedure.query(() => getFeaturedEvent()),
};
