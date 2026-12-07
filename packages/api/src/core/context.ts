import type { Session } from "@portfolio/auth";
import type { Database } from "@portfolio/db";

export type Context = {
  session: Session | null;
  db: Database;
  /** Salted hash of the client IP (never the IP itself); used for rate limiting. */
  clientHash: string;
  /** Whether this user is the site author (compares with AUTHOR_EMAIL). */
  isAuthor: (user: { email: string } | null | undefined) => boolean;
};
