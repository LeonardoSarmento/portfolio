import type { Database } from "@portfolio/db";
import { attachment } from "@portfolio/db/schema/attachment";
import { post } from "@portfolio/db/schema/post";
import { and, eq } from "drizzle-orm";

import type { ObjectStore } from "../core/storage";
import type { AttachmentKind } from "../schemas/attachment";

export type AttachmentRow = {
  id: string;
  key: string;
  name: string;
  size: number;
  contentType: string;
  kind: AttachmentKind;
};

/** Attachments of one post, oldest first. The caller decides whether the post may be read. */
export function listAttachments(db: Database, postId: string): Promise<Array<AttachmentRow>> {
  return db.query.attachment.findMany({
    columns: { id: true, key: true, name: true, size: true, contentType: true, kind: true },
    where: { postId },
    orderBy: { createdAt: "asc", id: "asc" },
  });
}

/** The object key of a post's cover, or null when it has none. */
export async function coverKey(db: Database, postId: string): Promise<string | null> {
  const found = await db.query.attachment.findFirst({
    columns: { key: true },
    where: { postId, kind: "cover" },
  });
  return found?.key ?? null;
}

/** Keys of every object a post owns; used before the post is deleted, since rows cascade but objects do not. */
export async function keysOfPost(db: Database, postId: string): Promise<Array<string>> {
  const rows = await db.query.attachment.findMany({ columns: { key: true }, where: { postId } });
  return rows.map((row) => row.key);
}

/** One attachment by its object key, with the status of the post it belongs to (for the GET route). */
export async function findByKey(db: Database, key: string) {
  const [found] = await db
    .select({
      key: attachment.key,
      name: attachment.name,
      size: attachment.size,
      contentType: attachment.contentType,
      postStatus: post.status,
    })
    .from(attachment)
    .innerJoin(post, eq(post.id, attachment.postId))
    .where(eq(attachment.key, key))
    .limit(1);
  return found ?? null;
}

export function findById(db: Database, id: string) {
  return db.query.attachment.findFirst({ columns: { id: true, key: true }, where: { id } });
}

export type NewAttachment = {
  postId: string;
  kind: AttachmentKind;
  /** Already sanitized and checked by `checkUpload`. */
  name: string;
  contentType: string;
  bytes: ArrayBuffer;
};

export type StoredAttachment = AttachmentRow;

export type StoreResult =
  | { ok: true; attachment: StoredAttachment; orphanKeys: Array<string> }
  | { ok: false; reason: "post_not_found" };

/**
 * Stores a file and its row. Order matters (ADR 0033): the object is written first, so a row never
 * points at a missing object. If the row write fails, the object is removed again. A new cover
 * replaces the old one in one batch; the old object is removed after the batch, and any object
 * that cannot be removed is returned in `orphanKeys` for the caller to log.
 */
export async function storeAttachment(
  db: Database,
  storage: ObjectStore,
  input: NewAttachment,
): Promise<StoreResult> {
  const owner = await db.query.post.findFirst({ columns: { id: true }, where: { id: input.postId } });
  if (!owner) {
    return { ok: false, reason: "post_not_found" };
  }

  const row = {
    id: crypto.randomUUID(),
    postId: input.postId,
    key: crypto.randomUUID(),
    name: input.name,
    contentType: input.contentType,
    size: input.bytes.byteLength,
    kind: input.kind,
  };

  await storage.put(row.key, input.bytes, { httpMetadata: { contentType: input.contentType } });

  let replacedKeys: Array<string> = [];
  try {
    if (input.kind === "cover") {
      const [removed] = await db.batch([
        db
          .delete(attachment)
          .where(and(eq(attachment.postId, input.postId), eq(attachment.kind, "cover")))
          .returning({ key: attachment.key }),
        db.insert(attachment).values(row),
      ]);
      replacedKeys = (removed as Array<{ key: string }>).map((old) => old.key);
    } else {
      await db.insert(attachment).values(row);
    }
  } catch (error) {
    // The row never landed: remove the object so nothing is left without a row.
    await storage.delete(row.key).catch(() => undefined);
    throw error;
  }

  const orphanKeys: Array<string> = [];
  for (const key of replacedKeys) {
    try {
      await storage.delete(key);
    } catch {
      orphanKeys.push(key);
    }
  }

  return {
    ok: true,
    attachment: {
      id: row.id,
      key: row.key,
      name: row.name,
      size: row.size,
      contentType: row.contentType,
      kind: row.kind,
    },
    orphanKeys,
  };
}

export type RemoveResult = { ok: true } | { ok: false; reason: "not_found" };

/**
 * Deletes the object, then the row. If the object delete fails, nothing changed and a retry is
 * safe. If the row delete fails after the object is gone, the row dangles: reads answer 404 and
 * a retry completes it, because deleting a missing R2 key is a no-op (ADR 0033).
 */
export async function removeAttachment(
  db: Database,
  storage: ObjectStore,
  id: string,
): Promise<RemoveResult> {
  const found = await findById(db, id);
  if (!found) {
    return { ok: false, reason: "not_found" };
  }
  await storage.delete(found.key);
  await db.delete(attachment).where(eq(attachment.id, id));
  return { ok: true };
}
