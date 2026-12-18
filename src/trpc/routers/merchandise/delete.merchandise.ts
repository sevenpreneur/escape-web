import { adminProcedure } from "@/trpc/init";
import { merchandiseIdSchema } from "./schema.merchandise";

export const deleteMerchandise = {
  merchandise: adminProcedure.input(merchandiseIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.merchandise_items.delete({ where: { id: input.id } });
    return { success: true as const };
  }),
};
