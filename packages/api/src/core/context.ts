import type { Session } from "@starter/auth";
import type { Database } from "@starter/db";

export type Context = {
  session: Session | null;
  db: Database;
  /** Whether this user is the site author (compares with AUTHOR_EMAIL). */
  isAuthor: (user: { email: string } | null | undefined) => boolean;
};
