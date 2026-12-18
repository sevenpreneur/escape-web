import { adminProcedure } from "@/trpc/init";
import { updatePlaylistSchema, playlistData } from "./schema.playlist";

export const updatePlaylist = {
  playlist: adminProcedure.input(updatePlaylistSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.playlist_items.update({
      where: { id: input.id },
      data: playlistData(input),
    });
    return { success: true as const };
  }),
};
