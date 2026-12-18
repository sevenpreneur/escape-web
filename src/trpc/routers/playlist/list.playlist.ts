import { getPlaylistItems } from "@/lib/queries";
import { adminProcedure, publicProcedure } from "@/trpc/init";
import { playlistSelect } from "./schema.playlist";

export const listPlaylist = {
  playlists: adminProcedure.query(({ ctx }) =>
    ctx.prisma.playlist_items.findMany({
      orderBy: { order_index: "asc" },
      select: playlistSelect,
    })
  ),
  playlistsPublic: publicProcedure.query(() => getPlaylistItems()),
};
