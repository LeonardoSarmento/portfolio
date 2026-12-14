import { sql } from "drizzle-orm";
import { check, index, snakeCase } from "drizzle-orm/sqlite-core";

/** The feed keeps this many of the latest posts. */
export const INSTAGRAM_FEED_MAX = 12;

/**
 * Cache of the author's latest Instagram posts, written only by the server's sync (cron). The public
 * route reads this table and never calls Instagram, so a visitor can neither see the token nor slow
 * the page down when Instagram is slow.
 */
export const instagramPost = snakeCase.table(
  "instagram_post",
  (t) => ({
    /** Instagram media id. */
    id: t.text().primaryKey(),
    mediaType: t.text().notNull(),
    /** Picture to draw: `media_url` for images, `thumbnail_url` for videos (or when `media_url` is missing). */
    imageUrl: t.text().notNull(),
    permalink: t.text().notNull(),
    caption: t.text().notNull().default(""),
    /** When it was posted on Instagram. */
    postedAt: t.integer({ mode: "timestamp_ms" }).notNull(),
  }),
  (table) => [
    index("instagram_post_posted_at_idx").on(table.postedAt),
    check("instagram_post_https_chk", sql`${table.imageUrl} like 'https://%' and ${table.permalink} like 'https://%'`),
  ],
);

/**
 * The long-lived Instagram token, a single row (`id = 'main'`). The cron renews it before the 60 days
 * run out and stores the new one here, so it outlives the secret first set on the Worker. Server only:
 * no route returns it.
 */
export const instagramToken = snakeCase.table("instagram_token", (t) => ({
  id: t.text().primaryKey(),
  token: t.text().notNull(),
  /** When the token stops working, if not renewed. */
  expiresAt: t.integer({ mode: "timestamp_ms" }).notNull(),
  /** Last successful feed sync. */
  syncedAt: t.integer({ mode: "timestamp_ms" }),
  /** Why the last sync failed; cleared on success. Never holds the token. */
  lastError: t.text(),
}));
