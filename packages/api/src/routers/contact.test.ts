import { message } from "@portfolio/db/schema/message";
import { describe, expect, it } from "vite-plus/test";

import { createTestContext } from "../testing/context";
import { appRouter } from "./index";

const valid = {
  name: "Ana",
  email: "ana@example.com",
  subject: "Olá",
  body: "Gostei do seu trabalho, vamos conversar?",
};

const char = (code: number) => String.fromCodePoint(code);

const caller = (ctx = createTestContext()) => ({ ctx, api: appRouter.createCaller(ctx) });

describe("contact.send", () => {
  it("is public and stores the message", async () => {
    const { ctx, api } = caller();
    await expect(api.contact.send(valid)).resolves.toEqual({ ok: true });
    expect(await ctx.db.select().from(message)).toHaveLength(1);
  });

  it("drops honeypot submissions silently", async () => {
    const { ctx, api } = caller();
    await expect(api.contact.send({ ...valid, website: "https://spam.test" })).resolves.toEqual({
      ok: true,
    });
    expect(await ctx.db.select().from(message)).toHaveLength(0);
  });

  it("validates the input", async () => {
    const { api } = caller();
    await expect(api.contact.send({ ...valid, email: "nao-e-email" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(api.contact.send({ ...valid, body: "curto" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("answers TOO_MANY_REQUESTS after the limit", async () => {
    const { api } = caller();
    for (let i = 0; i < 5; i += 1) {
      await api.contact.send(valid);
    }
    await expect(api.contact.send(valid)).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("rejects control and bidirectional override characters", async () => {
    const { api } = caller();
    await expect(api.contact.send({ ...valid, subject: "oi\u202E evil" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(api.contact.send({ ...valid, name: "a\u0000b" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("treats a long honeypot like a short one (no tell)", async () => {
    const { ctx, api } = caller();
    await expect(api.contact.send({ ...valid, website: "x".repeat(500) })).resolves.toEqual({
      ok: true,
    });
    expect(await ctx.db.select().from(message)).toHaveLength(0);
  });

  it("rejects invisible direction marks and C1 controls, and line breaks in one-line fields", async () => {
    const { api } = caller();
    for (const patch of [
      { name: `a${char(0x20_0f)}b` },
      { name: `a${char(0x06_1c)}b` },
      { subject: `a${char(0x0a)}b` },
      { body: `texto longo o bastante${char(0x85)}com NEL` },
    ]) {
      await expect(api.contact.send({ ...valid, ...patch })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
    }
  });

  it("still allows line breaks and tabs in the body", async () => {
    const { api } = caller();
    const body = ["Primeira linha", String.fromCodePoint(0x09) + "segunda linha com recuo"].join(
      String.fromCodePoint(0x0a),
    );
    await expect(api.contact.send({ ...valid, body })).resolves.toEqual({ ok: true });
  });
});
