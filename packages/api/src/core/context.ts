import type { Session } from "@portfolio/auth";
import type { Database } from "@portfolio/db";

import type { ObjectStore } from "./storage";

export type Context = {
  session: Session | null;
  db: Database;
  /** Salted hash of the client IP (never the IP itself); used for rate limiting. */
  clientHash: string;
  /** Whether this user is the site author (compares with AUTHOR_EMAIL). */
  isAuthor: (user: { email: string } | null | undefined) => boolean;
  /** Object storage for attachments (R2 in the server, an in-memory fake in tests). */
  storage: ObjectStore;
  /** Absolute URL of an attachment served by the server, from its object key. */
  attachmentUrl: (key: string) => string;
  /** Optional GitHub token (secret): lifts the anonymous rate limit of the profile sync. Absent in tests. */
  githubToken?: string;
};
