import type { Database } from "@portfolio/db";
import { message } from "@portfolio/db/schema/message";
import { eq, isNull, sql } from "drizzle-orm";

import type { ContactInput, MessageListInput } from "../schemas/message";

/** At most this many messages per client in the window below. */
export const MESSAGE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 } as const;

export type SendMessageResult = "sent" | "rate_limited";

/**
 * Stores a contact message unless the client has sent too many recently.
 *
 * The count and the insert are ONE statement (`INSERT ... SELECT ... WHERE count < max`), so parallel
 * requests cannot all read "0 recent" before any of them writes (a check-then-insert race).
 */
export async function sendMessage(
  db: Database,
  input: Omit<ContactInput, "website">,
  clientHash: string,
  now: number = Date.now(),
): Promise<SendMessageResult> {
  const since = now - MESSAGE_LIMIT.windowMs;
  const result = await db.run(sql`
    INSERT INTO message (id, name, email, subject, body, client_hash, created_at)
    SELECT ${crypto.randomUUID()}, ${input.name}, ${input.email}, ${input.subject}, ${input.body}, ${clientHash}, ${now}
    WHERE (
      SELECT count(*) FROM message WHERE client_hash = ${clientHash} AND created_at > ${since}
    ) < ${MESSAGE_LIMIT.max}
  `);

  return result.meta.changes > 0 ? "sent" : "rate_limited";
}

/** What the list shows: never the client hash (it exists only for rate limiting). */
const listColumns = {
  id: true,
  name: true,
  email: true,
  subject: true,
  readAt: true,
  createdAt: true,
} as const;

/** Author: messages newest first, one capped page at a time; the body is cut in SQL. */
export async function listMessages(db: Database, { limit, cursor }: MessageListInput) {
  const rows = await db.query.message.findMany({
    columns: listColumns,
    extras: { excerpt: (t) => sql<string>`substr(${t.body}, 1, 140)`.as("excerpt") },
    where: {
      ...(cursor && {
        RAW: (t) => sql`(${t.createdAt}, ${t.id}) < (${cursor.at}, ${cursor.id})`,
      }),
    },
    orderBy: { createdAt: "desc", id: "desc" },
    limit: limit + 1,
  });
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const hasMore = rows.length > limit && last !== undefined;
  return {
    items,
    nextCursor: hasMore ? { at: last.createdAt.getTime(), id: last.id } : null,
  };
}

export async function countUnread(db: Database): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(message)
    .where(isNull(message.readAt));
  return row?.n ?? 0;
}

export async function getMessage(db: Database, id: string) {
  const found = await db.query.message.findFirst({
    columns: { clientHash: false },
    where: { id },
  });
  return found ?? null;
}

/** Marks as read (keeping the first time) or back as unread. False when the message is gone. */
export async function setRead(db: Database, id: string, read: boolean, now: Date = new Date()) {
  const rows = await db
    .update(message)
    .set({ readAt: read ? sql`coalesce(${message.readAt}, ${now.getTime()})` : null })
    .where(eq(message.id, id))
    .returning({ id: message.id });
  return rows.length > 0;
}

export async function deleteMessage(db: Database, id: string) {
  const rows = await db.delete(message).where(eq(message.id, id)).returning({ id: message.id });
  return rows.length > 0;
}
