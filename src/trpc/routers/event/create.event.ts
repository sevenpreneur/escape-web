import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { adminProcedure } from "@/trpc/init";
import { createEventSchema, eventData, eventSlugBase } from "./schema.event";

export const createEvent = {
  event: adminProcedure
    .input(createEventSchema)
    .mutation(async ({ ctx, input }) => {
      const data = eventData(input);
      const baseSlug = eventSlugBase(input.title);
      for (let attempt = 0; attempt < 4; attempt++) {
        const slug =
          attempt === 0 ? baseSlug : `${baseSlug}-${randomUUID().slice(0, 8)}`;
        try {
          await ctx.prisma.$transaction(async (tx) => {
            if (data.is_featured) {
              await tx.events.updateMany({
                where: { is_featured: true },
                data: { is_featured: false },
              });
            }
            await tx.events.create({ data: { ...data, slug } });
          });
          return { success: true as const };
        } catch (error) {
          // This model's only unique fields are its generated UUID and slug.
          // A new transaction rolls back featured-state changes before retrying.
          if ((error as { code?: string }).code !== "P2002") throw error;
        }
      }
      throw new TRPCError({
        code: "CONFLICT",
        message: "Event belum tersimpan. Silakan coba lagi.",
      });
    }),
};
