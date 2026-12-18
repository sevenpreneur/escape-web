import { cache } from "react";
import { createCallerFactory, createTRPCContext } from "./init";
import { appRouter } from "./routers/_app";

const createCaller = createCallerFactory(appRouter);

export const getServerTRPC = cache(async () => {
  const ctx = await createTRPCContext();
  return createCaller(ctx);
});
