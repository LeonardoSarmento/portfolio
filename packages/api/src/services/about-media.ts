import type { Database } from "@portfolio/db";
import { ABOUT_PHOTOS_MAX, aboutMedia } from "@portfolio/db/schema/about-media";
import { asc, eq, sql } from "drizzle-orm";

import type { ObjectStore } from "../core/storage";

export type AboutPhotoRow = {
  id: string;
  key: string;
  name: string;
  contentType: string;
  size: number;
  alt: string;
  position: number;
};

const columns = {
  id: aboutMedia.id,
  key: aboutMedia.key,
  name: aboutMedia.name,
  contentType: aboutMedia.contentType,
  size: aboutMedia.size,
  alt: aboutMedia.alt,
  position: aboutMedia.position,
};

/** The gallery in order: by position, then by when it was added. */
export function listPhotos(db: Database): Promise<Array<AboutPhotoRow>> {
  return db.select(columns).from(aboutMedia).orderBy(asc(aboutMedia.position), asc(aboutMedia.createdAt), asc(aboutMedia.id));
}

/** One photo by its object key, for the public GET route. */
export async function findPhotoByKey(db: Database, key: string) {
  const [found] = await db
    .select({ key: aboutMedia.key, name: aboutMedia.name, contentType: aboutMedia.contentType })
    .from(aboutMedia)
    .where(eq(aboutMedia.key, key))
    .limit(1);
  return found ?? null;
}

export type AddPhotoResult = { ok: true; photo: AboutPhotoRow } | { ok: false; reason: "full" };

/**
 * Stores a photo and its row, at the end of the gallery. The object goes first, so a row never
 * points at a missing object; if the row write fails the object is removed again (ADR 0033). The
 * count check and the insert are one statement, so two uploads cannot both take the last slot.
 */
export async function addPhoto(
  db: Database,
  storage: ObjectStore,
  input: { name: string; contentType: string; bytes: ArrayBuffer },
): Promise<AddPhotoResult> {
  const row = {
    id: crypto.randomUUID(),
    key: crypto.randomUUID(),
    name: input.name,
    contentType: input.contentType,
    size: input.bytes.byteLength,
    alt: "",
  };
  await storage.put(row.key, input.bytes, { httpMetadata: { contentType: input.contentType } });
  try {
    const inserted = await db
      .insert(aboutMedia)
      .select(
        db
          .select({
            id: sql<string>`${row.id}`.as("id"),
            key: sql<string>`${row.key}`.as("key"),
            name: sql<string>`${row.name}`.as("name"),
            contentType: sql<string>`${row.contentType}`.as("content_type"),
            size: sql<number>`${row.size}`.as("size"),
            alt: sql<string>`${row.alt}`.as("alt"),
            position: sql<number>`coalesce(max(${aboutMedia.position}), -1) + 1`.as("position"),
            createdAt: sql<number>`cast(unixepoch('subsecond') * 1000 as integer)`.as("created_at"),
          })
          .from(aboutMedia)
          .having(sql`count(*) < ${ABOUT_PHOTOS_MAX}`),
      )
      .returning(columns);
    const photo = inserted[0];
    if (!photo) {
      await storage.delete(row.key).catch(() => undefined);
      return { ok: false, reason: "full" };
    }
    return { ok: true, photo };
  } catch (error) {
    await storage.delete(row.key).catch(() => undefined);
    throw error;
  }
}

/** Changes the alt text. False when the photo does not exist. */
export async function setAlt(db: Database, id: string, alt: string): Promise<boolean> {
  const rows = await db.update(aboutMedia).set({ alt }).where(eq(aboutMedia.id, id)).returning({ id: aboutMedia.id });
  return rows.length > 0;
}

/**
 * Moves a photo one place earlier or later by swapping with its neighbour. The positions are
 * rewritten as 0..n-1 in one batch, so gaps never build up. False when the photo does not exist.
 */
export async function movePhoto(db: Database, id: string, direction: "earlier" | "later"): Promise<boolean> {
  const rows = await listPhotos(db);
  const at = rows.findIndex((row) => row.id === id);
  if (at < 0) {
    return false;
  }
  const to = direction === "earlier" ? at - 1 : at + 1;
  if (to < 0 || to >= rows.length) {
    return true;
  }
  const ids = rows.map((row) => row.id);
  [ids[at], ids[to]] = [ids[to]!, ids[at]!];
  const [first, ...rest] = ids.map((photoId, position) => db.update(aboutMedia).set({ position }).where(eq(aboutMedia.id, photoId)));
  await db.batch([first!, ...rest]);
  return true;
}

/** Deletes the object, then the row. A retry after a failure is safe (deleting a missing key is a no-op). */
export async function removePhoto(db: Database, storage: ObjectStore, id: string): Promise<boolean> {
  const [found] = await db.select({ key: aboutMedia.key }).from(aboutMedia).where(eq(aboutMedia.id, id)).limit(1);
  if (!found) {
    return false;
  }
  await storage.delete(found.key);
  await db.delete(aboutMedia).where(eq(aboutMedia.id, id));
  return true;
}
