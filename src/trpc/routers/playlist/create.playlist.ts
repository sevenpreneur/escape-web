import { adminProcedure } from "@/trpc/init";
import { playlistInputSchema, playlistData } from "./schema.playlist";

export const createPlaylist = {
  playlist: adminProcedure.input(playlistInputSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.playlist_items.create({
      data: playlistData(input),
    });
    return { success: true as const };
  }),
};
