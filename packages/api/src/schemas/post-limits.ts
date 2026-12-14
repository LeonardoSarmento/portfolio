// The numbers and the one pure function of the post schemas that the browser needs at startup. They live apart from
// the zod schemas (post.ts) because zod is large, and a page that only needs "how many posts per page" must not carry it.
import { POST_VERSIONS_MAX } from "@portfolio/db/limits";

/** Server-side ceiling for list pages (ADR 0034, DB9): a caller can ask for less, never more. */
export const POSTS_PAGE = { default: 20, max: 50 } as const;

/** Search: the shortest and the longest term, and how many hits come back. */
export const POSTS_SEARCH = { minTerm: 2, maxTerm: 60, hits: 20 } as const;

/** Version history: the list pages at most as big as the store keeps per post. */
export const POST_VERSIONS_PAGE = { default: 20, max: POST_VERSIONS_MAX } as const;

/** The shape of a post's address segment: lowercase words joined by single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX = 80;

/** Whether a value is an address the server would accept (the same rule as the `slug` schema). */
export function isSlug(value: string): boolean {
  const slug = value.trim();
  return slug.length >= 1 && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug);
}

/**
 * A URL segment from a title: lowercase, accents removed, anything else becomes one hyphen.
 * Always satisfies the slug rule, or is empty when the title has no letters or digits.
 */
export function slugify(title: string) {
  return title
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replaceAll(/-+$/g, "");
}
