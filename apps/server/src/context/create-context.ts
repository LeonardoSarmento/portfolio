import type { Context as ApiContext } from "@portfolio/api/core/context";
import { isAuthor } from "@portfolio/auth";
import type { Context as HonoContext } from "hono";

import { ENV } from "../env.server";
import { createAuth } from "../services/auth";
import { getDb } from "../services/db";

export type CreateContextOptions = {
  context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions): Promise<ApiContext> {
  const db = getDb();
  const session = await createAuth(db).api.getSession({
    headers: context.req.raw.headers,
  });
  return {
    db,
    session,
    isAuthor: (user) => isAuthor(user, ENV),
  };
}
