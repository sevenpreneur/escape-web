import { adminProcedure } from "@/trpc/init";
import { playlistIdSchema } from "./schema.playlist";

export const deletePlaylist = {
  playlist: adminProcedure.input(playlistIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.playlist_items.delete({ where: { id: input.id } });
    return { success: true as const };
  }),
};
