import { createTRPCRouter } from "@/trpc/init";
import { listEvent } from "./event/list.event";
import { listMerchandise } from "./merchandise/list.merchandise";
import { listPlaylist } from "./playlist/list.playlist";

export const listRouter = createTRPCRouter({
  events: listEvent.events,
  pastEvents: listEvent.pastEvents,
  merchandiseItems: listMerchandise.merchandiseItems,
  merchandiseItemsPublic: listMerchandise.merchandiseItemsPublic,
  playlists: listPlaylist.playlists,
  playlistsPublic: listPlaylist.playlistsPublic,
});
