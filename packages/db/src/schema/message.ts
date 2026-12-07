import { sql } from "drizzle-orm";
import { check, index, snakeCase } from "drizzle-orm/sqlite-core";

/** Contact messages sent by visitors (no account). Read by the author. */
export const message = snakeCase.table(
  "message",
  (t) => ({
    id: t
      .text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: t.text().notNull(),
    email: t.text().notNull(),
    subject: t.text().notNull(),
    body: t.text().notNull(),
    /** Salted hash of the sender's IP: enough to rate limit, never the address itself. */
    clientHash: t.text().notNull(),
    /** When the author opened it; null while unread. */
    readAt: t.integer({ mode: "timestamp_ms" }),
    createdAt: t
      .integer({ mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
  }),
  (table) => [
    index("message_client_hash_created_at_idx").on(table.clientHash, table.createdAt),
    check("message_body_length_chk", sql`length(${table.body}) between 10 and 4000`),
  ],
);
