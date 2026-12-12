import { ATTACHMENT_LIMITS } from "@portfolio/db/schema/attachment";
import {
  attachmentForm,
  attachmentId,
  attachmentKey,
  checkUpload,
  UPLOAD_FRAMING_BYTES,
} from "@portfolio/api/schemas/attachment";
import { findPhotoByKey } from "@portfolio/api/services/about-media";
import {
  findByKey,
  removeAttachment,
  storeAttachment,
} from "@portfolio/api/services/attachments";
import { isAvatarKey } from "@portfolio/api/services/settings";
import { isAuthor } from "@portfolio/auth";
import type { EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { bodyLimit } from "hono/body-limit";

import { ENV } from "../env.server";
import { attachmentUrl } from "../services/attachment-url";
import { createAuth } from "../services/auth";
import { getDb } from "../services/db";

/**
 * Attachment routes (ADR 0016): writes need the author; reads of a draft's file need the author;
 * reads of a published post's file are public. Errors are `{ error: { code, message } }`.
 */
export const attachmentRoutes = new Hono<EvlogVariables>();

type Who = "anonymous" | "account" | "author";

async function whoIs(headers: Headers): Promise<Who> {
  const session = await createAuth(getDb()).api.getSession({ headers });
  if (!session) {
    return "anonymous";
  }
  return isAuthor(session.user, ENV) ? "author" : "account";
}

function fail(c: Context, status: 400 | 401 | 403 | 404 | 413 | 415, code: string, message: string) {
  return c.json({ error: { code, message } }, status);
}

/**
 * The Content-Disposition for a stored name. Images show inline; everything else downloads.
 * `filename*` carries the real name (RFC 5987), and `filename` an ASCII fallback.
 */
function contentDisposition(name: string, inline: boolean) {
  const fallback = name.replaceAll(/[^\x20-\x7e]/g, "_").replaceAll('"', "'");
  const encoded = encodeURIComponent(name).replaceAll(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${inline ? "inline" : "attachment"}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

const MAX_MB = ATTACHMENT_LIMITS.file / (1024 * 1024);

// Upload: the author only, checked before the body is read. The body limit covers the largest
// allowed file plus multipart framing, both with Content-Length and while streaming, so a chunked
// request cannot grow past it. The per-kind limit is checked after the file is read (checkUpload).
attachmentRoutes.post(
  "/attachments",
  async (c, next) => {
    const who = await whoIs(c.req.raw.headers);
    if (who === "anonymous") {
      return fail(c, 401, "UNAUTHORIZED", "Autenticação necessária");
    }
    if (who === "account") {
      return fail(c, 403, "FORBIDDEN", "Somente o autor");
    }
    await next();
  },
  bodyLimit({
    maxSize: ATTACHMENT_LIMITS.file + UPLOAD_FRAMING_BYTES,
    onError: (c) => fail(c, 413, "PAYLOAD_TOO_LARGE", `Arquivo maior que ${MAX_MB} MiB`),
  }),
  async (c) => {
    const log = c.get("log");

    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return fail(c, 400, "BAD_REQUEST", "Envie um formulário multipart");
    }

    const fields = attachmentForm.safeParse({ postId: form.get("postId"), kind: form.get("kind") });
    if (!fields.success) {
      return fail(c, 400, "BAD_REQUEST", "Campos inválidos: postId (uuid) e kind (file, image ou cover)");
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      return fail(c, 400, "BAD_REQUEST", "Envie o arquivo no campo file");
    }

    const bytes = await file.arrayBuffer();
    const checked = checkUpload({
      fileName: file.name,
      kind: fields.data.kind,
      bytes: new Uint8Array(bytes),
    });
    if (!checked.ok) {
      return fail(c, checked.status, checked.code, checked.message);
    }

    const result = await storeAttachment(getDb(), ENV.ATTACHMENTS, {
      postId: fields.data.postId,
      kind: fields.data.kind,
      name: checked.name,
      contentType: checked.contentType,
      bytes,
    });
    if (!result.ok) {
      return fail(c, 404, "NOT_FOUND", "Post não encontrado");
    }

    const { attachment } = result;
    log.set({
      attachment: { id: attachment.id, kind: attachment.kind, size: attachment.size },
      orphanObjects: result.orphanKeys.length,
    });
    return c.json(
      {
        id: attachment.id,
        name: attachment.name,
        size: attachment.size,
        contentType: attachment.contentType,
        kind: attachment.kind,
        url: attachmentUrl(attachment.key),
      },
      201,
    );
  },
);

// Read: a published post's file is public and cacheable for an hour; a draft's file is for the
// author only, and is never cached publicly (ADR 0016). Anyone else gets 404, not 403, so a draft's
// existence is not revealed.
attachmentRoutes.get("/attachments/:key", async (c) => {
  const key = attachmentKey.safeParse(c.req.param("key"));
  if (!key.success) {
    return fail(c, 404, "NOT_FOUND", "Anexo não encontrado");
  }
  const found = await findByKey(getDb(), key.data);
  if (!found) {
    // Not a post's file: it may be a photo of the About page, or the author's avatar. Both are public.
    const photo = await findPhotoByKey(getDb(), key.data);
    const avatar = photo ? false : await isAvatarKey(getDb(), key.data);
    const object = photo || avatar ? await ENV.ATTACHMENTS.get(key.data) : null;
    if (!object || (!photo && !avatar)) {
      return fail(c, 404, "NOT_FOUND", "Anexo não encontrado");
    }
    // The avatar row keeps no name or type: the object's own metadata (set on upload) gives the type.
    const contentType = photo
      ? photo.contentType
      : (object.httpMetadata?.contentType ?? "application/octet-stream");
    const name = photo ? photo.name : "avatar";
    return c.body(object.body, 200, {
      "Content-Type": contentType,
      "Content-Length": String(object.size),
      "Content-Disposition": contentDisposition(name, true),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    });
  }
  const published = found.postStatus === "published";
  if (!published && (await whoIs(c.req.raw.headers)) !== "author") {
    return fail(c, 404, "NOT_FOUND", "Anexo não encontrado");
  }
  const object = await ENV.ATTACHMENTS.get(key.data);
  if (!object) {
    return fail(c, 404, "NOT_FOUND", "Anexo não encontrado");
  }
  return c.body(object.body, 200, {
    "Content-Type": found.contentType,
    "Content-Length": String(object.size),
    "Content-Disposition": contentDisposition(found.name, found.contentType.startsWith("image/")),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": published ? "public, max-age=3600" : "private, no-store",
  });
});

// Delete: the author only. Object first, then the row (see removeAttachment for the failure cases).
attachmentRoutes.delete("/attachments/:id", async (c) => {
  const who = await whoIs(c.req.raw.headers);
  if (who === "anonymous") {
    return fail(c, 401, "UNAUTHORIZED", "Autenticação necessária");
  }
  if (who === "account") {
    return fail(c, 403, "FORBIDDEN", "Somente o autor");
  }
  const id = attachmentId.safeParse({ id: c.req.param("id") });
  if (!id.success) {
    return fail(c, 400, "BAD_REQUEST", "Identificador inválido");
  }
  const result = await removeAttachment(getDb(), ENV.ATTACHMENTS, id.data.id);
  if (!result.ok) {
    return fail(c, 404, "NOT_FOUND", "Anexo não encontrado");
  }
  c.get("log").set({ attachment: { id: id.data.id, removed: true } });
  return c.body(null, 204);
});
