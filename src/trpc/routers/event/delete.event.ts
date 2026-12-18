import { adminProcedure } from "@/trpc/init";
import { eventIdSchema } from "./schema.event";

export const deleteEvent = {
  event: adminProcedure.input(eventIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.events.delete({ where: { id: input.id } });
    return { success: true as const };
  }),
};
