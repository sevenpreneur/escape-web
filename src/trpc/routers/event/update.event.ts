import { adminProcedure } from "@/trpc/init";
import { eventData, updateEventSchema } from "./schema.event";

export const updateEvent = {
  event: adminProcedure.input(updateEventSchema).mutation(async ({ ctx, input }) => {
    const data = eventData(input);
    await ctx.prisma.$transaction(async (tx) => {
      if (data.is_featured) {
        await tx.events.updateMany({
          where: { id: { not: input.id }, is_featured: true },
          data: { is_featured: false },
        });
      }
      await tx.events.update({ where: { id: input.id }, data });
    });
    return { success: true as const };
  }),
};
