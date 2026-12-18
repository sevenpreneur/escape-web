import { adminProcedure } from "@/trpc/init";
import { bannerData, bannerInputSchema } from "./schema.banner";

export const createBanner = {
  banner: adminProcedure.input(bannerInputSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.promotional_banner_data.create({ data: bannerData(input) });
    return { success: true as const };
  }),
};
