import { adminProcedure } from "@/trpc/init";
import { merchandiseInputSchema, merchandiseData } from "./schema.merchandise";

export const createMerchandise = {
  merchandise: adminProcedure.input(merchandiseInputSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.merchandise_items.create({
      data: merchandiseData(input),
    });
    return { success: true as const };
  }),
};
