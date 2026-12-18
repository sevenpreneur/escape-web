import { createTRPCRouter } from "@/trpc/init";
import { readBanner } from "./banner/read.banner";
import { readEvent } from "./event/read.event";
import { readHero } from "./hero/read.hero";
import { readMerchandise } from "./merchandise/read.merchandise";
import { readPlaylist } from "./playlist/read.playlist";

export const readRouter = createTRPCRouter({
  banner: readBanner.banner,
  bannerAdmin: readBanner.bannerAdmin,
  event: readEvent.event,
  featuredEvent: readEvent.featuredEvent,
  hero: readHero.hero,
  heroByContext: readHero.heroByContext,
  merchandise: readMerchandise.merchandise,
  playlist: readPlaylist.playlist,
});
