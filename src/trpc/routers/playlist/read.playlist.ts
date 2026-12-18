import { adminProcedure } from "@/trpc/init";
import { playlistIdSchema, playlistSelect } from "./schema.playlist";

export const readPlaylist = {
  playlist: adminProcedure.input(playlistIdSchema).query(({ ctx, input }) =>
    ctx.prisma.playlist_items.findUnique({
      where: { id: input.id },
      select: playlistSelect,
    })
  ),
};
