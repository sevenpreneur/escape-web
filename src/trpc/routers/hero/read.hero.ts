import { getHeroEventData } from "@/lib/queries";
import { adminProcedure, publicProcedure } from "@/trpc/init";
import { heroContextSchema, heroSelect } from "./schema.hero";

export const readHero = {
  hero: adminProcedure.input(heroContextSchema).query(({ ctx, input }) =>
    ctx.prisma.hero_event_data.findUnique({
      where: { page_context: input.pageContext },
      select: heroSelect,
    })
  ),
  heroByContext: publicProcedure.input(heroContextSchema)
    .query(({ input }) => getHeroEventData(input.pageContext)),
};
