import { message } from "@portfolio/db/schema/message";
import { describe, expect, it } from "vite-plus/test";

import { createTestDb } from "@portfolio/db/testing/d1";
import { MESSAGE_LIMIT, sendMessage } from "./messages";

const input = {
  name: "Ana",
  email: "ana@example.com",
  subject: "Olá",
  body: "Gostei do seu trabalho, vamos conversar?",
};

describe("sendMessage", () => {
  it("stores the message with the client hash", async () => {
    const db = createTestDb();
    expect(await sendMessage(db, input, "client-a")).toBe("sent");

    const rows = await db.select().from(message);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ...input, clientHash: "client-a" });
    expect(rows[0]?.id).toBeTruthy();
  });

  it("blocks a client after the limit but not other clients", async () => {
    const db = createTestDb();
    const now = Date.now();
    for (let i = 0; i < MESSAGE_LIMIT.max; i += 1) {
      expect(await sendMessage(db, input, "client-a", now + i)).toBe("sent");
    }
    expect(await sendMessage(db, input, "client-a", now + 10)).toBe("rate_limited");
    expect(await sendMessage(db, input, "client-b", now + 10)).toBe("sent");
    expect(await db.select().from(message)).toHaveLength(MESSAGE_LIMIT.max + 1);
  });

  it("lets the client send again after the window", async () => {
    const db = createTestDb();
    const now = Date.now();
    for (let i = 0; i < MESSAGE_LIMIT.max; i += 1) {
      await sendMessage(db, input, "client-a", now + i);
    }
    const later = now + MESSAGE_LIMIT.windowMs + 1000;
    expect(await sendMessage(db, input, "client-a", later)).toBe("sent");
  });

  it("rejects a body the database CHECK forbids", async () => {
    const db = createTestDb();
    await expect(sendMessage(db, { ...input, body: "curto" }, "client-a")).rejects.toThrow();
  });

  it("never stores more than the limit under parallel requests", async () => {
    const db = createTestDb();
    const results = await Promise.all(
      Array.from({ length: 20 }, () => sendMessage(db, input, "client-a")),
    );
    expect(results.filter((result) => result === "sent")).toHaveLength(MESSAGE_LIMIT.max);
    expect(await db.select().from(message)).toHaveLength(MESSAGE_LIMIT.max);
  });
});
