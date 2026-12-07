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
