import { ATTACHMENT_LIMITS } from "@portfolio/db/schema/attachment";
import { checkUpload, UPLOAD_FRAMING_BYTES } from "@portfolio/api/schemas/attachment";
import { storeAvatar } from "@portfolio/api/services/settings";
import { isAuthor } from "@portfolio/auth";
import type { EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { bodyLimit } from "hono/body-limit";

import { ENV } from "../env.server";
import { attachmentUrl } from "../services/attachment-url";
import { createAuth } from "../services/auth";
import { getDb } from "../services/db";

/** Upload of the author's avatar: the author only. Reading is public, through `/attachments/:key`. */
export const settingsAvatarRoutes = new Hono<EvlogVariables>();

function fail(c: Context, status: 400 | 401 | 403 | 413 | 415, code: string, message: string) {
  return c.json({ error: { code, message } }, status);
}

const MAX_MB = ATTACHMENT_LIMITS.image / (1024 * 1024);

settingsAvatarRoutes.post(
  "/settings/avatar",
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
    // An avatar is an image: same type and signature rules as a photo (SVG is refused, ADR 0016).
    const checked = checkUpload({
      fileName: file.name,
      kind: "image",
      bytes: new Uint8Array(bytes),
    });
    if (!checked.ok) {
      return fail(c, checked.status, checked.code, checked.message);
    }
    const key = await storeAvatar(getDb(), ENV.ATTACHMENTS, {
      contentType: checked.contentType,
      bytes,
    });
    c.get("log").set({ avatar: { size: bytes.byteLength } });
    return c.json({ url: attachmentUrl(key) }, 201);
  },
);
