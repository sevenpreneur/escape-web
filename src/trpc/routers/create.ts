import { createTRPCRouter } from "@/trpc/init";
import { createBanner } from "./banner/create.banner";
import { createEvent } from "./event/create.event";
import { createHero } from "./hero/create.hero";
import { createMerchandise } from "./merchandise/create.merchandise";
import { createPlaylist } from "./playlist/create.playlist";
import { createStorage } from "./storage/create.storage";

export const createRouter = createTRPCRouter({
  banner: createBanner.banner,
  event: createEvent.event,
  hero: createHero.hero,
  merchandise: createMerchandise.merchandise,
  playlist: createPlaylist.playlist,
  uploadURL: createStorage.uploadURL,
});
