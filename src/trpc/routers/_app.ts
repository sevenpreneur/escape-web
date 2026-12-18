import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { createTRPCRouter } from "../init";
import { authRouter } from "./auth/auth.router";
import { createRouter } from "./create";
import { readRouter } from "./read";
import { updateRouter } from "./update";
import { deleteRouter } from "./delete";
import { listRouter } from "./list";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  create: createRouter,
  read: readRouter,
  update: updateRouter,
  delete: deleteRouter,
  list: listRouter,
});

export type AppRouter = typeof appRouter;
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
