import type { Database } from "@portfolio/db";
import { SITE_SETTINGS_ID, siteSettings } from "@portfolio/db/schema/site-settings";
import { and, eq } from "drizzle-orm";

import type { ObjectStore } from "../core/storage";
import type { BackgroundInput, CompanionInput, ProfilePatch, SettingsSaveInput } from "../schemas/settings";
import { PROFILE_LINK_KEYS, PROFILE_TEXT_KEYS } from "../schemas/settings";

/** What the author overrode. A key that is missing means the site's default. */
export type SiteProfile = Partial<Record<(typeof PROFILE_TEXT_KEYS)[number], string>> & {
  links?: Partial<Record<(typeof PROFILE_LINK_KEYS)[number], string>>;
};

export type SiteCompanion = NonNullable<CompanionInput>;
export type SiteBackground = NonNullable<BackgroundInput>;

export type SettingsRow = {
  profile: SiteProfile;
  /** null means the default companion. */
  companion: SiteCompanion | null;
  /** null means the default background. */
  background: SiteBackground | null;
  /** The R2 key of the avatar. Internal: the route turns it into a URL and never returns it. */
  avatarKey: string | null;
  updatedAt: string | null;
};

const columns = {
  profile: siteSettings.profile,
  companion: siteSettings.companion,
  background: siteSettings.background,
  avatarKey: siteSettings.avatarKey,
  updatedAt: siteSettings.updatedAt,
};

/** The stored settings. Reading creates nothing: a missing row is the defaults. */
export async function getSettings(db: Database): Promise<SettingsRow> {
  const [row] = await db
    .select(columns)
    .from(siteSettings)
    .where(eq(siteSettings.id, SITE_SETTINGS_ID))
    .limit(1);
  if (!row) {
    return { profile: {}, companion: null, background: null, avatarKey: null, updatedAt: null };
  }
  return {
    profile: row.profile as SiteProfile,
    companion: (row.companion as SiteCompanion | null) ?? null,
    background: (row.background as SiteBackground | null) ?? null,
    avatarKey: row.avatarKey ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Sets or removes one override. An empty string or null removes it, so the site's default returns. */
function applyText(target: Record<string, unknown>, key: string, value: string | null | undefined) {
  if (value === undefined) {
    return;
  }
  if (value === null || value === "") {
    delete target[key];
  } else {
    target[key] = value;
  }
}

/**
 * Merges a patch over the stored profile. Keys the patch leaves out keep their value; an empty
 * value deletes the key; `links` is merged the same way, one link at a time, and dropped when empty.
 */
export function mergeProfile(stored: SiteProfile, patch: ProfilePatch): SiteProfile {
  const next: Record<string, unknown> = { ...stored };
  for (const key of PROFILE_TEXT_KEYS) {
    applyText(next, key, patch[key]);
  }
  if (patch.links) {
    const links: Record<string, unknown> = { ...stored.links };
    for (const key of PROFILE_LINK_KEYS) {
      applyText(links, key, patch.links[key]);
    }
    if (Object.keys(links).length > 0) {
      next.links = links;
    } else {
      delete next.links;
    }
  }
  return next as SiteProfile;
}

/**
 * Saves the part of the settings that came in. A profile is merged over the stored one; a companion
 * replaces the stored one when its key is present (null clears it). The row is written in one
 * statement, so it is created by the first save and updated after that.
 */
export async function saveSettings(db: Database, input: SettingsSaveInput): Promise<SettingsRow> {
  const stored = await getSettings(db);
  const profile = input.profile ? mergeProfile(stored.profile, input.profile) : stored.profile;
  const companion = input.companion === undefined ? stored.companion : input.companion;
  const background = input.background === undefined ? stored.background : input.background;
  const updatedAt = new Date();
  await db
    .insert(siteSettings)
    .values({ id: SITE_SETTINGS_ID, profile, companion, background, updatedAt })
    .onConflictDoUpdate({ target: siteSettings.id, set: { profile, companion, background, updatedAt } });
  return getSettings(db);
}

/** True when the key is the avatar of the site, for the public GET route. */
export async function isAvatarKey(db: Database, key: string): Promise<boolean> {
  const [found] = await db
    .select({ id: siteSettings.id })
    .from(siteSettings)
    .where(and(eq(siteSettings.id, SITE_SETTINGS_ID), eq(siteSettings.avatarKey, key)))
    .limit(1);
  return found !== undefined;
}

/**
 * Points the avatar at a new object, or at none (null). The row is written first; the previous
 * object is removed last, so a failure never leaves the row pointing at a deleted object. If the
 * previous object cannot be removed, the request still succeeds and the object is left behind.
 */
export async function setAvatarKey(
  db: Database,
  storage: ObjectStore,
  newKey: string | null,
): Promise<void> {
  const [current] = await db
    .select({ avatarKey: siteSettings.avatarKey })
    .from(siteSettings)
    .where(eq(siteSettings.id, SITE_SETTINGS_ID))
    .limit(1);
  const previous = current?.avatarKey ?? null;
  const updatedAt = new Date();
  await db
    .insert(siteSettings)
    .values({ id: SITE_SETTINGS_ID, avatarKey: newKey, updatedAt })
    .onConflictDoUpdate({ target: siteSettings.id, set: { avatarKey: newKey, updatedAt } });
  if (previous && previous !== newKey) {
    await storage.delete(previous).catch(() => undefined);
  }
}

/**
 * Stores an avatar and points the site at it. The object goes first, so the row never points at a
 * missing object; if the row write fails the new object is removed again (as addPhoto does).
 */
export async function storeAvatar(
  db: Database,
  storage: ObjectStore,
  input: { contentType: string; bytes: ArrayBuffer },
): Promise<string> {
  const key = crypto.randomUUID();
  await storage.put(key, input.bytes, { httpMetadata: { contentType: input.contentType } });
  try {
    await setAvatarKey(db, storage, key);
  } catch (error) {
    await storage.delete(key).catch(() => undefined);
    throw error;
  }
  return key;
}
