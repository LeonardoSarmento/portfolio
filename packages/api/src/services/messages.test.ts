import { message } from "@portfolio/db/schema/message";
import { describe, expect, it } from "vite-plus/test";

import { createTestDb } from "@portfolio/db/testing/d1";
import {
  MESSAGE_LIMIT,
  countUnread,
  deleteMessage,
  getMessage,
  listMessages,
  sendMessage,
  setRead,
} from "./messages";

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

describe("author inbox", () => {
  const seed = async (count: number) => {
    const db = createTestDb();
    const now = Date.now();
    for (let i = 0; i < count; i += 1) {
      await sendMessage(db, { ...input, subject: `Assunto ${i}` }, `client-${i}`, now + i * 1000);
    }
    return db;
  };

  it("lists newest first, in pages, without the client hash", async () => {
    const db = await seed(5);
    const first = await listMessages(db, { limit: 2 });
    expect(first.items.map((m) => m.subject)).toEqual(["Assunto 4", "Assunto 3"]);
    expect(first.nextCursor).not.toBeNull();
    expect(first.items[0]).not.toHaveProperty("clientHash");
    expect(first.items[0]?.excerpt).toBe(input.body);

    const second = await listMessages(db, { limit: 2, cursor: first.nextCursor ?? undefined });
    expect(second.items.map((m) => m.subject)).toEqual(["Assunto 2", "Assunto 1"]);
    const last = await listMessages(db, { limit: 2, cursor: second.nextCursor ?? undefined });
    expect(last.items.map((m) => m.subject)).toEqual(["Assunto 0"]);
    expect(last.nextCursor).toBeNull();
  });

  it("marks as read keeping the first time, and back as unread", async () => {
    const db = await seed(2);
    const [target] = (await listMessages(db, { limit: 5 })).items;
    expect(await countUnread(db)).toBe(2);

    expect(await setRead(db, target!.id, true, new Date(1000))).toBe(true);
    expect(await setRead(db, target!.id, true, new Date(9000))).toBe(true);
    expect((await getMessage(db, target!.id))?.readAt?.getTime()).toBe(1000);
    expect(await countUnread(db)).toBe(1);

    await setRead(db, target!.id, false);
    expect((await getMessage(db, target!.id))?.readAt).toBeNull();
    expect(await countUnread(db)).toBe(2);
  });

  it("gets one message without the client hash, and null for a missing one", async () => {
    const db = await seed(1);
    const [row] = (await listMessages(db, { limit: 5 })).items;
    const found = await getMessage(db, row!.id);
    expect(found).toMatchObject({ body: input.body, email: input.email });
    expect(found).not.toHaveProperty("clientHash");
    expect(await getMessage(db, crypto.randomUUID())).toBeNull();
  });

  it("deletes a message and reports a missing one", async () => {
    const db = await seed(2);
    const [row] = (await listMessages(db, { limit: 5 })).items;
    expect(await deleteMessage(db, row!.id)).toBe(true);
    expect(await deleteMessage(db, row!.id)).toBe(false);
    expect(await setRead(db, row!.id, true)).toBe(false);
    expect(await db.select().from(message)).toHaveLength(1);
  });
});
