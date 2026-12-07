import type { Database } from "@portfolio/db";
import { sql } from "drizzle-orm";

import type { ContactInput } from "../schemas/message";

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
