import {
  ATTACHMENT_KINDS,
  ATTACHMENT_LIMITS,
  ATTACHMENT_NAME_MAX,
} from "@portfolio/db/schema/attachment";
import { z } from "zod";

export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

/** Extra bytes a multipart request may carry on top of the file: boundaries and the form fields. */
export const UPLOAD_FRAMING_BYTES = 64 * 1024;

type Signature = { offset: number; bytes: ReadonlyArray<number> };

type FileType = { contentType: string; image: boolean; signature: ReadonlyArray<Signature> | null };

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

/**
 * The only types accepted, by extension. The browser's declared type is ignored (it is often
 * empty or generic). SVG is refused on purpose: it can carry script (ADR 0016). Images are
 * checked against their signature (magic bytes) so a file cannot pass as an image by its name.
 */
const FILE_TYPES: ReadonlyMap<string, FileType> = new Map([
  ["pdf", { contentType: "application/pdf", image: false, signature: [{ offset: 0, bytes: ascii("%PDF") }] }],
  ["zip", { contentType: "application/zip", image: false, signature: [{ offset: 0, bytes: [0x50, 0x4b, 0x03, 0x04] }] }],
  ["txt", { contentType: "text/plain; charset=utf-8", image: false, signature: null }],
  ["md", { contentType: "text/markdown; charset=utf-8", image: false, signature: null }],
  ["json", { contentType: "application/json; charset=utf-8", image: false, signature: null }],
  ["png", { contentType: "image/png", image: true, signature: [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47] }] }],
  ["jpg", { contentType: "image/jpeg", image: true, signature: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }] }],
  ["jpeg", { contentType: "image/jpeg", image: true, signature: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }] }],
  ["gif", { contentType: "image/gif", image: true, signature: [{ offset: 0, bytes: ascii("GIF8") }] }],
  [
    "webp",
    {
      contentType: "image/webp",
      image: true,
      signature: [
        { offset: 0, bytes: ascii("RIFF") },
        { offset: 8, bytes: ascii("WEBP") },
      ],
    },
  ],
]);

/**
 * A stored name: no path, no control characters, no quotes or reserved symbols, no leading dots,
 * at most ATTACHMENT_NAME_MAX characters. Keeps the extension, which decides the type.
 */
export function sanitizeFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .normalize("NFC")
    // eslint-disable-next-line no-control-regex -- stripping control characters is the point
    .replaceAll(/[\u0000-\u001f\u007f-\u009f"\\/:*?<>|]/g, "_")
    .replaceAll(/\s+/g, " ")
    .replace(/^[\s.]+/, "")
    .trim();
  const clipped = [...cleaned].slice(0, ATTACHMENT_NAME_MAX).join("");
  return clipped.length > 0 ? clipped : "arquivo";
}

function typeOf(name: string): FileType | undefined {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? FILE_TYPES.get(name.slice(dot + 1).toLowerCase()) : undefined;
}

const hasSignature = (bytes: Uint8Array, signature: ReadonlyArray<Signature>) =>
  signature.every(({ offset, bytes: expected }) =>
    expected.every((byte, index) => bytes[offset + index] === byte),
  );

export type UploadRejected = {
  ok: false;
  status: 400 | 413 | 415;
  code: "BAD_REQUEST" | "PAYLOAD_TOO_LARGE" | "UNSUPPORTED_MEDIA_TYPE";
  message: string;
};

export type UploadAccepted = {
  ok: true;
  name: string;
  contentType: string;
  image: boolean;
};

const reject = (
  status: UploadRejected["status"],
  code: UploadRejected["code"],
  message: string,
): UploadRejected => ({ ok: false, status, code, message });

/**
 * Decides whether an upload may be stored. Pure: no I/O. The byte limit depends on the kind, and
 * covers and images must be images (ADR 0029).
 */
export function checkUpload(input: {
  fileName: string;
  kind: AttachmentKind;
  bytes: Uint8Array;
}): UploadAccepted | UploadRejected {
  const name = sanitizeFileName(input.fileName);
  const type = typeOf(name);
  if (!type) {
    return reject(415, "UNSUPPORTED_MEDIA_TYPE", "Tipo de arquivo não permitido");
  }
  if (input.kind !== "file" && !type.image) {
    return reject(415, "UNSUPPORTED_MEDIA_TYPE", "Imagens e capas precisam ser PNG, JPEG, WebP ou GIF");
  }
  if (input.bytes.byteLength === 0) {
    return reject(400, "BAD_REQUEST", "O arquivo está vazio");
  }
  const limit = input.kind === "file" ? ATTACHMENT_LIMITS.file : ATTACHMENT_LIMITS.image;
  if (input.bytes.byteLength > limit) {
    return reject(413, "PAYLOAD_TOO_LARGE", `Arquivo maior que ${limit / (1024 * 1024)} MiB`);
  }
  if (type.signature && !hasSignature(input.bytes, type.signature)) {
    return reject(415, "UNSUPPORTED_MEDIA_TYPE", "O conteúdo não corresponde ao tipo do arquivo");
  }
  return { ok: true, name, contentType: type.contentType, image: type.image };
}

/** The non-file fields of the multipart upload. */
export const attachmentForm = z.object({
  postId: z.uuid(),
  kind: z.enum(ATTACHMENT_KINDS),
});

export const attachmentId = z.object({ id: z.uuid() });
export const attachmentKey = z.uuid();
