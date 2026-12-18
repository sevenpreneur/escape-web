import { adminProcedure } from "@/trpc/init";
import { merchandiseIdSchema, merchandiseSelect } from "./schema.merchandise";

export const readMerchandise = {
  merchandise: adminProcedure.input(merchandiseIdSchema).query(({ ctx, input }) =>
    ctx.prisma.merchandise_items.findUnique({
      where: { id: input.id },
      select: merchandiseSelect,
    })
  ),
};
