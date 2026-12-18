import { createTRPCRouter } from "@/trpc/init";
import { deleteEvent } from "./event/delete.event";
import { deleteMerchandise } from "./merchandise/delete.merchandise";
import { deletePlaylist } from "./playlist/delete.playlist";

export const deleteRouter = createTRPCRouter({
  event: deleteEvent.event,
  merchandise: deleteMerchandise.merchandise,
  playlist: deletePlaylist.playlist,
});
