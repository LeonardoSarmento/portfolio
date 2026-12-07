import { describe, expect, it } from "vite-plus/test";

import { authorSession, createTestContext, otherSession } from "../testing/context";
import { appRouter } from "./index";

/** Security matrix for author-only procedures (ADR 0030): no session, other account, author. */
const call = (session: ReturnType<typeof createTestContext>["session"]) =>
  appRouter.createCaller(createTestContext({ session })).privateData();

describe("privateData (authorProcedure)", () => {
  it("rejects a request without session", async () => {
    await expect(call(null)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects a signed-in account that is not the author", async () => {
    await expect(call(otherSession)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("lets the author in", async () => {
    await expect(call(authorSession)).resolves.toMatchObject({ message: "This is private" });
  });
});

describe("message inbox (authorProcedure)", () => {
  const id = "00000000-0000-4000-8000-000000000000";
  const calls = {
    list: (c: ReturnType<typeof appRouter.createCaller>) => c.message.list(),
    unreadCount: (c: ReturnType<typeof appRouter.createCaller>) => c.message.unreadCount(),
    byId: (c: ReturnType<typeof appRouter.createCaller>) => c.message.byId({ id }),
    setRead: (c: ReturnType<typeof appRouter.createCaller>) => c.message.setRead({ id, read: true }),
    delete: (c: ReturnType<typeof appRouter.createCaller>) => c.message.delete({ id }),
  };

  for (const [name, run] of Object.entries(calls)) {
    it(`${name}: rejects no session, rejects another account, lets the author in`, async () => {
      const as = (session: ReturnType<typeof createTestContext>["session"]) =>
        appRouter.createCaller(createTestContext({ session }));
      await expect(run(as(null))).rejects.toMatchObject({ code: "UNAUTHORIZED" });
      await expect(run(as(otherSession))).rejects.toMatchObject({ code: "FORBIDDEN" });
      // The author passes the gate: it either works or is "not found", never a permission error.
      await run(as(authorSession)).catch((error: { code: string }) =>
        expect(error.code).toBe("NOT_FOUND"),
      );
    });
  }
});
