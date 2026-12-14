// Limits and lists shared by the database schema, the API validation and the browser. They live here, with no imports,
// because the browser bundle reads them through the API schemas and must not drag drizzle-orm along.

/** Upload ceilings in bytes (ADR 0029). The database enforces them too; the API checks first. */
export const ATTACHMENT_LIMITS = {
  file: 10 * 1024 * 1024,
  image: 5 * 1024 * 1024,
} as const;

/** Longest stored file name, in characters. */
export const ATTACHMENT_NAME_MAX = 120;

/** `file`: download; `image`: inline in the body; `cover`: the post's cover (one per post). */
export const ATTACHMENT_KINDS = ["file", "image", "cover"] as const;

/** At most this many photos on the About page ("Fora do código"). */
export const ABOUT_PHOTOS_MAX = 12;

/** Longest alt text, in characters. */
export const ABOUT_ALT_MAX = 160;

/** How many versions each post keeps (oldest are pruned in the same batch as the write). */
export const POST_VERSIONS_MAX = 50;
