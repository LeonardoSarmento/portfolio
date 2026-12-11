import { ABOUT_PHOTOS_MAX } from "@portfolio/db/schema/about-media";
import { ATTACHMENT_LIMITS } from "@portfolio/db/schema/attachment";
import { checkUpload, UPLOAD_FRAMING_BYTES } from "@portfolio/api/schemas/attachment";
import { addPhoto } from "@portfolio/api/services/about-media";
import { isAuthor } from "@portfolio/auth";
import type { EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { bodyLimit } from "hono/body-limit";

import { ENV } from "../env.server";
import { attachmentUrl } from "../services/attachment-url";
import { createAuth } from "../services/auth";
import { getDb } from "../services/db";

/** Upload of a photo for the About page: the author only. Reading is public, through `/attachments/:key`. */
export const aboutPhotoRoutes = new Hono<EvlogVariables>();

function fail(c: Context, status: 400 | 401 | 403 | 409 | 413 | 415, code: string, message: string) {
  return c.json({ error: { code, message } }, status);
}

const MAX_MB = ATTACHMENT_LIMITS.image / (1024 * 1024);

aboutPhotoRoutes.post(
  "/about/photos",
  async (c, next) => {
    const session = await createAuth(getDb()).api.getSession({ headers: c.req.raw.headers });
    if (!session) {
      return fail(c, 401, "UNAUTHORIZED", "Autenticação necessária");
    }
    if (!isAuthor(session.user, ENV)) {
      return fail(c, 403, "FORBIDDEN", "Somente o autor");
    }
    await next();
  },
  bodyLimit({
    maxSize: ATTACHMENT_LIMITS.image + UPLOAD_FRAMING_BYTES,
    onError: (c) => fail(c, 413, "PAYLOAD_TOO_LARGE", `Arquivo maior que ${MAX_MB} MiB`),
  }),
  async (c) => {
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return fail(c, 400, "BAD_REQUEST", "Envie um formulário multipart");
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      return fail(c, 400, "BAD_REQUEST", "Envie o arquivo no campo file");
    }
    const bytes = await file.arrayBuffer();
    // A photo is an image: same type and signature rules as a cover (SVG is refused, ADR 0016).
    const checked = checkUpload({ fileName: file.name, kind: "image", bytes: new Uint8Array(bytes) });
    if (!checked.ok) {
      return fail(c, checked.status, checked.code, checked.message);
    }
    const result = await addPhoto(getDb(), ENV.ATTACHMENTS, {
      name: checked.name,
      contentType: checked.contentType,
      bytes,
    });
    if (!result.ok) {
      return fail(c, 409, "CONFLICT", `A página Sobre aceita até ${ABOUT_PHOTOS_MAX} fotos. Remova uma para enviar outra.`);
    }
    c.get("log").set({ aboutPhoto: { id: result.photo.id, size: result.photo.size } });
    const { photo } = result;
    return c.json({ id: photo.id, name: photo.name, alt: photo.alt, size: photo.size, url: attachmentUrl(photo.key) }, 201);
  },
);
