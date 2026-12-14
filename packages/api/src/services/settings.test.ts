import type { Database } from "@portfolio/db";
import { siteSettings } from "@portfolio/db/schema/site-settings";
import { createTestDb } from "@portfolio/db/testing/d1";
import { describe, expect, it } from "vite-plus/test";

import { memoryStorage } from "../testing/context";
import { getSettings, isAvatarKey, saveSettings, setAvatarKey, storeAvatar } from "./settings";

const companion = (name = "Bot azul") => ({
  definition: {
    version: 1 as const,
    id: "bot-azul",
    name,
    body: { path: "M0 0 L10 0 L10 10 Z" },
    eyes: { x: 30, y: 40, spacing: 12, scale: 1 },
  },
  color: "#1a73e8",
});

const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]).buffer;

describe("getSettings", () => {
  it("returns the defaults on an empty database and creates no row", async () => {
    const db = createTestDb();
    expect(await getSettings(db)).toEqual({
      profile: {},
      companion: null,
      background: null,
      avatarKey: null,
      updatedAt: null,
    });
    expect(await db.select().from(siteSettings)).toHaveLength(0);
  });
});

describe("saveSettings: profile", () => {
  it("creates the single row on the first save and keeps updating it", async () => {
    const db = createTestDb();
    const first = await saveSettings(db, { profile: { name: "Leonardo" } });
    expect(first.profile).toEqual({ name: "Leonardo" });
    expect(first.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    await saveSettings(db, { profile: { city: "Recife" } });
    const rows = await db.select().from(siteSettings);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe("site");
  });

  it("merges a patch over the stored profile: keys left out keep their value", async () => {
    const db = createTestDb();
    await saveSettings(db, {
      profile: {
        name: "Leonardo",
        headline: "Engenheiro",
        links: { github: "https://github.com/leo" },
      },
    });
    const merged = await saveSettings(db, { profile: { headline: "Desenvolvedor" } });
    expect(merged.profile).toEqual({
      name: "Leonardo",
      headline: "Desenvolvedor",
      links: { github: "https://github.com/leo" },
    });
  });

  it("deletes a key when the patch sends an empty string or null", async () => {
    const db = createTestDb();
    await saveSettings(db, { profile: { name: "Leonardo", city: "Recife", tagline: "Olá" } });
    const after = await saveSettings(db, { profile: { name: "", city: null } });
    expect(after.profile).toEqual({ tagline: "Olá" });
  });

  it("merges links one at a time and drops the links object when it is empty", async () => {
    const db = createTestDb();
    await saveSettings(db, {
      profile: { links: { github: "https://github.com/leo", email: "leo@example.com" } },
    });
    const one = await saveSettings(db, { profile: { links: { email: "" } } });
    expect(one.profile).toEqual({ links: { github: "https://github.com/leo" } });

    const none = await saveSettings(db, { profile: { links: { github: null } } });
    expect(none.profile).toEqual({});
  });

  it("writes an empty profile back to the defaults without losing the companion", async () => {
    const db = createTestDb();
    await saveSettings(db, { profile: { name: "Leonardo" }, companion: companion() });
    const after = await saveSettings(db, { profile: { name: "" } });
    expect(after.profile).toEqual({});
    expect(after.companion).toEqual(companion());
  });
});

describe("saveSettings: companion", () => {
  it("stores a companion, keeps it when the key is left out, and clears it with null", async () => {
    const db = createTestDb();
    const set = await saveSettings(db, { companion: companion() });
    expect(set.companion).toEqual(companion());

    const kept = await saveSettings(db, { profile: { name: "Ana" } });
    expect(kept.companion).toEqual(companion());

    const cleared = await saveSettings(db, { companion: null });
    expect(cleared.companion).toBeNull();
    expect((await getSettings(db)).companion).toBeNull();
  });

  it("replaces the stored companion when the key is present", async () => {
    const db = createTestDb();
    await saveSettings(db, { companion: companion("Primeiro") });
    const replaced = await saveSettings(db, { companion: companion("Segundo") });
    expect(replaced.companion?.definition.name).toBe("Segundo");
  });
});

describe("avatar", () => {
  it("stores the object first, points the row at it, and reads it back by key", async () => {
    const db = createTestDb();
    const storage = memoryStorage();
    const key = await storeAvatar(db, storage, { contentType: "image/png", bytes: png() });
    expect(storage.objects.has(key)).toBe(true);
    expect((await getSettings(db)).avatarKey).toBe(key);
    expect(await isAvatarKey(db, key)).toBe(true);
    expect(await isAvatarKey(db, "outra-chave")).toBe(false);
  });

  it("replaces the avatar and removes the previous object", async () => {
    const db = createTestDb();
    const storage = memoryStorage();
    const first = await storeAvatar(db, storage, { contentType: "image/png", bytes: png() });
    const second = await storeAvatar(db, storage, { contentType: "image/png", bytes: png() });
    expect(first).not.toBe(second);
    expect(storage.objects.has(first)).toBe(false);
    expect(storage.objects.has(second)).toBe(true);
    expect((await getSettings(db)).avatarKey).toBe(second);
  });

  it("setAvatarKey(null) clears the row and removes the object", async () => {
    const db = createTestDb();
    const storage = memoryStorage();
    const key = await storeAvatar(db, storage, { contentType: "image/png", bytes: png() });
    await setAvatarKey(db, storage, null);
    expect((await getSettings(db)).avatarKey).toBeNull();
    expect(storage.objects.has(key)).toBe(false);
  });

  it("removes the new object again when the row write fails", async () => {
    const db = createTestDb();
    const storage = memoryStorage();
    const broken = {
      select: db.select.bind(db),
      insert: () => {
        throw new Error("falha no banco");
      },
    } as unknown as Database;
    await expect(
      storeAvatar(broken, storage, { contentType: "image/png", bytes: png() }),
    ).rejects.toThrow("falha no banco");
    expect(storage.objects.size).toBe(0);
  });
});

describe("background", () => {
  const mode = { mode: "aurora", pulses: false, pointer: true } as const;

  it("is the default (null) until the author chooses", async () => {
    const db = createTestDb();
    expect((await getSettings(db)).background).toBeNull();
  });

  it("stores a background, keeps it when the key is left out, and clears it with null", async () => {
    const db = createTestDb();
    expect((await saveSettings(db, { background: mode })).background).toEqual(mode);
    expect((await saveSettings(db, { profile: { name: "Ana" } })).background).toEqual(mode);
    expect((await saveSettings(db, { background: null })).background).toBeNull();
  });
});
