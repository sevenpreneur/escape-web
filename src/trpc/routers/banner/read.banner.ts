import { adminProcedure, publicProcedure } from "@/trpc/init";
import type { TRPCContext } from "@/trpc/init";
import { bannerSelect } from "./schema.banner";

function getBanner(ctx: TRPCContext) {
  return ctx.prisma.promotional_banner_data.findFirst({
    orderBy: { id: "asc" },
    select: bannerSelect,
  });
}

export const readBanner = {
  banner: publicProcedure.query(({ ctx }) => getBanner(ctx)),
  bannerAdmin: adminProcedure.query(({ ctx }) => getBanner(ctx)),
};
