import { createTRPCRouter } from "@/trpc/init";
import { updateBanner } from "./banner/update.banner";
import { updateEvent } from "./event/update.event";
import { updateHero } from "./hero/update.hero";
import { updateMerchandise } from "./merchandise/update.merchandise";
import { updatePlaylist } from "./playlist/update.playlist";

export const updateRouter = createTRPCRouter({
  banner: updateBanner.banner,
  event: updateEvent.event,
  hero: updateHero.hero,
  merchandise: updateMerchandise.merchandise,
  playlist: updatePlaylist.playlist,
});
