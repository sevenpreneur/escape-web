import { adminProcedure } from "@/trpc/init";
import { heroData, heroInputSchema } from "./schema.hero";

export const updateHero = {
  hero: adminProcedure.input(heroInputSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.hero_event_data.update({
      where: { page_context: input.page_context },
      data: heroData(input),
    });
    return { success: true as const };
  }),
};
