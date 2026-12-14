import { POST_VERSIONS_MAX } from "@portfolio/db/schema/post-version";
import { z } from "zod";

import { hasUnsafeChars, noUnsafe } from "./text";

/** Server-side ceiling for list pages (ADR 0034, DB9): a caller can ask for less, never more. */
export const POSTS_PAGE = { default: 20, max: 50 } as const;

const slug = z
  .string()
  .trim()
  .min(1, "Informe o endereço")
  .max(80, "No máximo 80 caracteres")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens");

/**
 * A URL segment from a title: lowercase, accents removed, anything else becomes one hyphen.
 * Always satisfies the `slug` rule below, or is empty when the title has no letters or digits.
 */
export function slugify(title: string) {
  return title
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
    .slice(0, 80)
    .replaceAll(/-+$/g, "");
}

const label = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(30, "No máximo 30 caracteres")
  .regex(/^[\p{L}\p{N}][\p{L}\p{N}-]*$/u, "Label inválida");

/** What the author sends to create or replace a post. Shared with the editor form. */
export const postInput = z.object({
  slug,
  subject: z
    .string()
    .trim()
    .min(1, "Informe o assunto")
    .max(200, "No máximo 200 caracteres")
    .refine((v) => !hasUnsafeChars(v), noUnsafe),
  // Markdown may keep tab and line breaks; NUL and other controls are refused (SQLite's length()
  // stops at NUL, which would void the body-size CHECK). An empty body is a valid draft.
  body: z
    .string()
    .max(100_000, "Texto longo demais")
    .refine((v) => !hasUnsafeChars(v, true), noUnsafe),
  labels: z
    .array(label)
    .max(8, "No máximo 8 labels")
    .transform((list) => [...new Set(list)]),
});

/** Keyset cursor: the `(timestamp, id)` of the last row of the previous page. */
export const postCursor = z.object({ at: z.number().int(), id: z.string().max(64) });

export const postListInput = z
  .object({
    limit: z.number().int().min(1).max(POSTS_PAGE.max).default(POSTS_PAGE.default),
    cursor: postCursor.optional(),
  })
  .default({ limit: POSTS_PAGE.default });

/** Search ceiling: a term is a few words, and a page of hits is one screen of the search panel. */
export const POSTS_SEARCH = { minTerm: 2, maxTerm: 60, hits: 20 } as const;

export const postSearchInput = z.object({
  term: z
    .string()
    .trim()
    .min(POSTS_SEARCH.minTerm, "Digite ao menos 2 caracteres")
    .max(POSTS_SEARCH.maxTerm, "No máximo 60 caracteres")
    .refine((v) => !hasUnsafeChars(v), noUnsafe),
});

export const postId = z.object({ id: z.uuid() });

/**
 * Publishing may carry the date the post first came out, so an imported post keeps its own. It
 * cannot be in the future: scheduling is a separate feature (F3), not a loophole here.
 */
export const postPublishInput = z.object({
  id: z.uuid(),
  at: z.iso
    .datetime()
    .refine((value) => Date.parse(value) <= Date.now() + 60_000, "A data não pode estar no futuro")
    .optional(),
});
/** Version history: the list pages at most as big as the store keeps per post. */
export const POST_VERSIONS_PAGE = { default: 20, max: POST_VERSIONS_MAX } as const;

export const postVersionsInput = z.object({
  id: z.uuid(),
  limit: z.number().int().min(1).max(POST_VERSIONS_PAGE.max).default(POST_VERSIONS_PAGE.default),
  cursor: postCursor.optional(),
});

/** One version, always read through its post (a version id alone is not enough, RPC7). */
export const postVersionRef = z.object({ postId: z.uuid(), id: z.uuid() });

export const postSlug = z.object({ slug });
export const postUpdateInput = postInput.extend({ id: z.uuid() });

export type PostInput = z.infer<typeof postInput>;
export type PostListInput = z.infer<typeof postListInput>;
export type PostCursor = z.infer<typeof postCursor>;
