import type { Session } from "@portfolio/auth";
import type { Database } from "@portfolio/db";

export type Context = {
  session: Session | null;
  db: Database;
  /** Whether this user is the site author (compares with AUTHOR_EMAIL). */
  isAuthor: (user: { email: string } | null | undefined) => boolean;
};
