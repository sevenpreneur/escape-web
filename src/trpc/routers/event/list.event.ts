import { getPastEvents, serializeEvent } from "@/lib/queries";
import { adminProcedure, publicProcedure } from "@/trpc/init";

export const listEvent = {
  events: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.prisma.events.findMany({
      orderBy: [{ is_featured: "desc" }, { start_at: "desc" }],
    });
    return rows.map(serializeEvent);
  }),
  pastEvents: publicProcedure.query(() => getPastEvents()),
};
