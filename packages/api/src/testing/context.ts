import type { Context } from "../core/context";
import { createTestDb } from "@portfolio/db/testing/d1";

const AUTHOR_EMAIL = "autor@example.com";

type Session = NonNullable<Context["session"]>;

/** Builds the inner tRPC context without HTTP (ADR 0030). */
export function createTestContext(overrides: Partial<Context> = {}): Context {
  return {
    db: createTestDb(),
    clientHash: "client-a",
    session: null,
    isAuthor: (user) => user?.email === AUTHOR_EMAIL,
    ...overrides,
  };
}

export function sessionOf(email: string) {
  return { user: { email }, session: {} } as unknown as Session;
}

export const authorSession = sessionOf(AUTHOR_EMAIL);
export const otherSession = sessionOf("visitante@example.com");
