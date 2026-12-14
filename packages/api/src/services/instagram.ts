import type { Database } from "@portfolio/db";
import { INSTAGRAM_FEED_MAX, instagramPost, instagramToken } from "@portfolio/db/schema/instagram";
import { desc, eq, notInArray } from "drizzle-orm";

const GRAPH = "https://graph.instagram.com";
const DAY = 86_400_000;
const TOKEN_ROW = "main";

/** Renew when fewer than this many days are left (the token lives 60; Instagram needs it to be 24 h old). */
export const RENEW_WITHIN_DAYS = 30;

type Fetch = typeof fetch;

export type FeedPost = {
  id: string;
  mediaType: string;
  imageUrl: string;
  permalink: string;
  caption: string;
  postedAt: Date;
};

type RawMedia = {
  id?: unknown;
  media_type?: unknown;
  media_url?: unknown;
  thumbnail_url?: unknown;
  permalink?: unknown;
  caption?: unknown;
  timestamp?: unknown;
};

const isHttps = (value: unknown): value is string => typeof value === "string" && value.startsWith("https://");

/**
 * One Instagram media item as a feed post, or null when it cannot be shown. The picture is
 * `media_url`, except for videos, which use `thumbnail_url`; a video with protected audio can come
 * without `media_url`, so any item falls back to the thumbnail. Carousels use their cover.
 */
export function toFeedPost(raw: RawMedia): FeedPost | null {
  const isVideo = raw.media_type === "VIDEO";
  const imageUrl = isVideo ? (isHttps(raw.thumbnail_url) ? raw.thumbnail_url : null) : isHttps(raw.media_url) ? raw.media_url : isHttps(raw.thumbnail_url) ? raw.thumbnail_url : null;
  const postedAt = typeof raw.timestamp === "string" ? new Date(raw.timestamp) : null;
  if (typeof raw.id !== "string" || !imageUrl || !isHttps(raw.permalink) || !postedAt || Number.isNaN(postedAt.getTime())) {
    return null;
  }
  return {
    id: raw.id,
    mediaType: typeof raw.media_type === "string" ? raw.media_type : "IMAGE",
    imageUrl,
    permalink: raw.permalink,
    caption: typeof raw.caption === "string" ? raw.caption.slice(0, 2200) : "",
    postedAt,
  };
}

/** The latest posts, newest first. Throws with a message that never contains the token. */
export async function fetchLatestMedia(token: string, doFetch: Fetch = fetch): Promise<Array<FeedPost>> {
  const url = new URL(`${GRAPH}/me/media`);
  url.searchParams.set("fields", "id,media_type,media_url,thumbnail_url,permalink,caption,timestamp");
  url.searchParams.set("limit", String(INSTAGRAM_FEED_MAX));
  url.searchParams.set("access_token", token);
  const response = await doFetch(url);
  if (!response.ok) {
    throw new Error(`Instagram respondeu ${response.status} ao listar a mídia`);
  }
  const body = (await response.json().catch(() => null)) as { data?: Array<RawMedia> } | null;
  if (!body || !Array.isArray(body.data)) {
    throw new Error("Resposta inesperada da Instagram ao listar a mídia");
  }
  const posts = body.data.map(toFeedPost).filter((post): post is FeedPost => post !== null);
  // Items came back but none could be read (Instagram changed a field?): that is a failure, not "no posts".
  if (body.data.length > 0 && posts.length === 0) {
    throw new Error("Instagram devolveu mídia que não deu para ler");
  }
  return posts;
}

/** Exchanges a long-lived token for a fresh one (valid 60 more days). */
export async function refreshToken(token: string, doFetch: Fetch = fetch): Promise<{ token: string; expiresInSeconds: number }> {
  const url = new URL(`${GRAPH}/refresh_access_token`);
  url.searchParams.set("grant_type", "ig_refresh_token");
  url.searchParams.set("access_token", token);
  const response = await doFetch(url);
  if (!response.ok) {
    throw new Error(`Instagram respondeu ${response.status} ao renovar o token`);
  }
  const body = (await response.json().catch(() => null)) as { access_token?: unknown; expires_in?: unknown } | null;
  if (!body || typeof body.access_token !== "string" || typeof body.expires_in !== "number") {
    throw new Error("Resposta inesperada da Instagram ao renovar o token");
  }
  return { token: body.access_token, expiresInSeconds: body.expires_in };
}

/** The feed shown on the site: from the cache only. */
export async function listFeed(db: Database): Promise<Array<FeedPost>> {
  return db.select().from(instagramPost).orderBy(desc(instagramPost.postedAt)).limit(INSTAGRAM_FEED_MAX);
}

export type SyncResult =
  | { ok: true; posts: number; renewed: boolean }
  | { ok: false; reason: "no-token" | "failed"; error?: string };

/**
 * One run of the cron: picks the token (the stored one, else the secret set on the Worker), renews
 * it when it is close to expiring, reads the latest posts and replaces the cache. A failure keeps
 * the old cache, so the site keeps showing the last good feed, and is recorded in `lastError`.
 *
 * The stored token wins over the secret once a row exists. If it is revoked (password change, app
 * removed), delete the row `instagram_token` in D1 and set the new secret: the next run seeds from it.
 * A renewal that fails does not stop the sync while the token still reads the media; it is retried on
 * the next run and reported in `lastError`.
 */
export async function syncFeed(
  db: Database,
  options: { seedToken?: string; now?: Date; fetch?: Fetch } = {},
): Promise<SyncResult> {
  const now = options.now ?? new Date();
  const doFetch = options.fetch ?? fetch;
  let token = "";
  let expiresAt = now;

  const save = async (patch: { token: string; expiresAt: Date; syncedAt?: Date | null; lastError?: string | null }) => {
    await db
      .insert(instagramToken)
      .values({ id: TOKEN_ROW, ...patch })
      .onConflictDoUpdate({ target: instagramToken.id, set: patch });
  };

  try {
    const [stored] = await db.select().from(instagramToken).where(eq(instagramToken.id, TOKEN_ROW)).limit(1);
    token = stored?.token ?? options.seedToken?.trim() ?? "";
    if (!token) {
      return { ok: false, reason: "no-token" };
    }
    // A token from the secret has an unknown age, so its expiry is "now": it is renewed on the first run.
    expiresAt = stored?.expiresAt ?? now;
    let renewed = false;
    let renewError: string | null = null;
    if (expiresAt.getTime() - now.getTime() < RENEW_WITHIN_DAYS * DAY) {
      try {
        const next = await refreshToken(token, doFetch);
        token = next.token;
        expiresAt = new Date(now.getTime() + next.expiresInSeconds * 1000);
        renewed = true;
        // Saved at once: the old token is not guaranteed to work after this call.
        await save({ token, expiresAt });
      } catch (error) {
        renewError = error instanceof Error ? error.message : "Falha ao renovar o token";
      }
    }
    const posts = await fetchLatestMedia(token, doFetch);
    await db.batch([
      posts.length > 0
        ? db.delete(instagramPost).where(notInArray(instagramPost.id, posts.map((post) => post.id)))
        : db.delete(instagramPost),
      ...posts.map((post) =>
        db.insert(instagramPost).values(post).onConflictDoUpdate({ target: instagramPost.id, set: post }),
      ),
    ]);
    await save({ token, expiresAt, syncedAt: now, lastError: renewError });
    return { ok: true, posts: posts.length, renewed };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha desconhecida";
    if (token) {
      await save({ token, expiresAt, lastError: message }).catch(() => {});
    }
    return { ok: false, reason: "failed", error: message };
  }
}
