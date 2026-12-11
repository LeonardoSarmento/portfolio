import type { Context } from "../core/context";
import type { ObjectStore } from "../core/storage";
import { createTestDb } from "@portfolio/db/testing/d1";

const AUTHOR_EMAIL = "autor@example.com";

type Session = NonNullable<Context["session"]>;

/** In-memory stand-in for R2 (the test runtime has no bucket). */
export function memoryStorage(): ObjectStore & { objects: Map<string, ArrayBuffer> } {
  const objects = new Map<string, ArrayBuffer>();
  return {
    objects,
    async put(key, body) {
      objects.set(key, body);
      return {};
    },
    async get(key) {
      const body = objects.get(key);
      return body ? { body: new Response(body).body!, size: body.byteLength } : null;
    },
    async delete(key) {
      objects.delete(key);
    },
  };
}

/** Builds the inner tRPC context without HTTP (ADR 0030). */
export function createTestContext(overrides: Partial<Context> = {}): Context {
  return {
    db: createTestDb(),
    clientHash: "client-a",
    session: null,
    isAuthor: (user) => user?.email === AUTHOR_EMAIL,
    storage: memoryStorage(),
    attachmentUrl: (key) => `https://server.test/attachments/${key}`,
    ...overrides,
  };
}

export function sessionOf(email: string) {
  return { user: { email }, session: {} } as unknown as Session;
}

export const authorSession = sessionOf(AUTHOR_EMAIL);
export const otherSession = sessionOf("visitante@example.com");
