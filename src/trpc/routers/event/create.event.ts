import { adminProcedure } from "@/trpc/init";
import { createEventSchema, eventData } from "./schema.event";

export const createEvent = {
  event: adminProcedure.input(createEventSchema).mutation(async ({ ctx, input }) => {
    const data = eventData(input);
    await ctx.prisma.$transaction(async (tx) => {
      if (data.is_featured) {
        await tx.events.updateMany({
          where: { is_featured: true },
          data: { is_featured: false },
        });
      }
      await tx.events.create({ data });
    });
    return { success: true as const };
  }),
};
