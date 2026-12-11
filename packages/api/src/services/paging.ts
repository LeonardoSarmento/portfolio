import type { PostCursor } from "../schemas/post";

export type Page<T> = { items: Array<T>; nextCursor: PostCursor | null };

/** Fetch one extra row to know whether another page exists, then drop it. */
export function toPage<T extends { id: string }>(
  rows: Array<T>,
  limit: number,
  at: (row: T) => Date | null,
): Page<T> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const lastAt = last ? at(last) : null;
  const hasMore = rows.length > limit && last !== undefined && lastAt !== null;
  return { items, nextCursor: hasMore ? { at: lastAt.getTime(), id: last.id } : null };
}
