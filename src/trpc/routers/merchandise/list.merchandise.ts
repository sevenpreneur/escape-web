import { getMerchandiseItems } from "@/lib/queries";
import { adminProcedure, publicProcedure } from "@/trpc/init";
import { merchandiseSelect } from "./schema.merchandise";

export const listMerchandise = {
  merchandiseItems: adminProcedure.query(({ ctx }) =>
    ctx.prisma.merchandise_items.findMany({
      orderBy: { order_index: "asc" },
      select: merchandiseSelect,
    })
  ),
  merchandiseItemsPublic: publicProcedure.query(() => getMerchandiseItems()),
};
