import type { Context as ApiContext } from "@portfolio/api/core/context";
import { clientIpKey } from "@portfolio/api/services/client";
import { isAuthor } from "@portfolio/auth";
import type { Context as HonoContext } from "hono";

import { ENV } from "../env.server";
import { attachmentUrl } from "../services/attachment-url";
import { createAuth } from "../services/auth";
import { getDb } from "../services/db";

/** SHA-256 of `secret:ip`: stable per client, useless without the secret. */
async function hashClient(ip: string | null, secret: string) {
  const bytes = new TextEncoder().encode(`${secret}:${clientIpKey(ip)}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export type CreateContextOptions = {
  context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions): Promise<ApiContext> {
  const db = getDb();
  const session = await createAuth(db).api.getSession({
    headers: context.req.raw.headers,
  });
  const clientHash = await hashClient(
    context.req.header("cf-connecting-ip") ?? null,
    ENV.BETTER_AUTH_SECRET,
  );
  return {
    db,
    clientHash,
    session,
    isAuthor: (user) => isAuthor(user, ENV),
    storage: ENV.ATTACHMENTS,
    attachmentUrl,
    githubToken: String(ENV.GITHUB_TOKEN ?? "") || undefined,
  };
}
