import { adminProcedure } from "@/trpc/init";
import { bannerData, updateBannerSchema } from "./schema.banner";

export const updateBanner = {
  banner: adminProcedure.input(updateBannerSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.promotional_banner_data.update({
      where: { id: input.id },
      data: bannerData(input),
    });
    return { success: true as const };
  }),
};
