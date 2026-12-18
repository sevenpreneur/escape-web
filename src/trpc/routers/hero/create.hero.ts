import { adminProcedure } from "@/trpc/init";
import { heroData, heroInputSchema } from "./schema.hero";

export const createHero = {
  hero: adminProcedure.input(heroInputSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.hero_event_data.create({
      data: { page_context: input.page_context, ...heroData(input) },
    });
    return { success: true as const };
  }),
};
