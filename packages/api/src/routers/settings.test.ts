import { describe, expect, it } from "vite-plus/test";

import { storeAvatar } from "../services/settings";
import { authorSession, createTestContext, otherSession } from "../testing/context";
import { appRouter } from "./index";

type Session = ReturnType<typeof createTestContext>["session"];

/** One shared database and storage per test; callers differ only by session. */
function setup() {
  const base = createTestContext();
  const as = (session: Session) => appRouter.createCaller({ ...base, session }).settings;
  return { base, anon: as(null), other: as(otherSession), author: as(authorSession) };
}

const save = (c: ReturnType<typeof setup>["anon"]) => c.save({ profile: { name: "Leonardo" } });
const removeAvatar = (c: ReturnType<typeof setup>["anon"]) => c.removeAvatar();

describe("settings.get (public)", () => {
  it("lets a visitor read the defaults", async () => {
    const { anon } = setup();
    await expect(anon.get()).resolves.toEqual({
      profile: {},
      companion: null,
      background: null,
      avatarUrl: null,
      updatedAt: null,
    });
  });

  it("returns the avatar as a URL and never the key", async () => {
    const { base, anon } = setup();
    const key = await storeAvatar(base.db, base.storage, {
      contentType: "image/png",
      bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer,
    });
    const result = await anon.get();
    expect(result.avatarUrl).toBe(`https://server.test/attachments/${key}`);
    expect(result).not.toHaveProperty("avatarKey");
    expect(JSON.stringify(result)).not.toContain('"avatarKey"');
  });
});

describe("settings.save (authorProcedure)", () => {
  it("rejects no session with UNAUTHORIZED and another account with FORBIDDEN", async () => {
    const { anon, other } = setup();
    await expect(save(anon)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(save(other)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("lets the author save, and the visitor then reads the saved profile", async () => {
    const { anon, author } = setup();
    const saved = await author.save({ profile: { name: "Leonardo" } });
    expect(saved.profile).toEqual({ name: "Leonardo" });
    expect((await anon.get()).profile).toEqual({ name: "Leonardo" });
  });

  it("refuses an invalid companion before it reaches the service", async () => {
    const { author } = setup();
    await expect(
      author.save({
        companion: {
          definition: {
            version: 1,
            id: "bot",
            name: "Bot",
            body: { path: "M0 0 <script>" },
            eyes: { x: 30, y: 40, spacing: 12, scale: 1 },
          },
          color: "#1a73e8",
        },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("settings.removeAvatar (authorProcedure)", () => {
  it("rejects no session with UNAUTHORIZED and another account with FORBIDDEN", async () => {
    const { anon, other } = setup();
    await expect(removeAvatar(anon)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(removeAvatar(other)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("lets the author remove the avatar", async () => {
    const { base, author, anon } = setup();
    await storeAvatar(base.db, base.storage, {
      contentType: "image/png",
      bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer,
    });
    await expect(author.removeAvatar()).resolves.toEqual({ ok: true });
    expect((await anon.get()).avatarUrl).toBeNull();
  });
});
