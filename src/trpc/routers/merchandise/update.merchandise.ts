import { adminProcedure } from "@/trpc/init";
import { updateMerchandiseSchema, merchandiseData } from "./schema.merchandise";

export const updateMerchandise = {
  merchandise: adminProcedure.input(updateMerchandiseSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.merchandise_items.update({
      where: { id: input.id },
      data: merchandiseData(input),
    });
    return { success: true as const };
  }),
};
