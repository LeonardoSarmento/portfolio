import type { AppRouter } from "@portfolio/api/routers/index";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { ENV } from "@/env.public";
import { useTRPC } from "@/utils/trpc";
import { useT } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import type { Translate } from "@/i18n/translate";

const PT = createTranslate("pt-BR");

/**
 * Attachments of a post (files, images and the cover). The server keeps the rules; these mirror
 * them so a wrong file is refused before it is sent. The server's own message is what the author
 * sees when it refuses something this list did not catch.
 */

export type AttachmentKind = "file" | "image" | "cover";

/** One attachment as the server returns it: the URL is ready, the object key never reaches the web. */
export type Attachment = {
  id: string;
  name: string;
  size: number;
  contentType: string;
  kind: AttachmentKind;
  url: string;
};

/** Ceilings in bytes, as the server has them (ATTACHMENT_LIMITS). */
export const ATTACHMENT_MAX = { file: 10 * 1024 * 1024, image: 5 * 1024 * 1024 } as const;

/** Text files the reader shows inline, and only when they are small. */
export const INLINE_TEXT_MAX = 64 * 1024;

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"] as const;
const ALLOWED_EXTENSIONS = ["pdf", "zip", "txt", "md", "json", ...IMAGE_EXTENSIONS] as const;
const TEXT_EXTENSIONS = ["txt", "md", "json"] as const;

/** The accept attribute of the file inputs: the same list the server allows. */
export const ACCEPT = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",");

export class AttachmentError extends Error {}

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};

export const isImageName = (name: string) => (IMAGE_EXTENSIONS as ReadonlyArray<string>).includes(extensionOf(name));
export const isInlineText = (attachment: Attachment) =>
  (TEXT_EXTENSIONS as ReadonlyArray<string>).includes(extensionOf(attachment.name)) &&
  attachment.size <= INLINE_TEXT_MAX;

/** "512 B", "84 KB", "1,5 MB": the size a person reads, in Brazilian Portuguese. */
export function formatSize(bytes: number, locale: string = "pt-BR") {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toLocaleString(locale, { maximumFractionDigits: 1 })} MB`;
}

/**
 * The first problem with a file the author picked, in Portuguese, or null when it may be sent.
 * `kind` decides the rules: a cover and an image must be an image; a file may be any allowed type.
 */
export function problemWith(file: File, kind: AttachmentKind, t: Translate = PT): string | null {
  const ext = extensionOf(file.name);
  if (!(ALLOWED_EXTENSIONS as ReadonlyArray<string>).includes(ext)) {
    return t("postTools.problems.notAllowed", file.name);
  }
  if (kind !== "file" && !isImageName(file.name)) {
    return t("postTools.problems.imagesOnly");
  }
  if (file.size === 0) {
    return t("postTools.problems.empty", file.name);
  }
  const limit = kind === "file" ? ATTACHMENT_MAX.file : ATTACHMENT_MAX.image;
  if (file.size > limit) {
    return kind === "file" ? t("postTools.problems.tooBigFiles", file.name, formatSize(limit)) : t("postTools.problems.tooBigImages", file.name, formatSize(limit));
  }
  return null;
}

export const serverUrl = () => ENV.VITE_SERVER_URL.replace(/\/$/, "");

/** The server's error text, `{ error: { message } }`, or a generic one when the body is not that. */
export function messageOf(status: number, body: unknown, t: Translate = PT) {
  const message = (body as { error?: { message?: unknown } } | null)?.error?.message;
  if (typeof message === "string" && message) {
    return message;
  }
  if (status === 401) {
    return t("postTools.problems.session");
  }
  if (status === 403) {
    return t("postTools.problems.authorOnly");
  }
  return t("postTools.problems.generic", status);
}

/**
 * Sends one file. XMLHttpRequest, not fetch, because it reports how much has gone up. Resolves with
 * the created attachment; rejects with an AttachmentError whose message is for the author.
 */
export function uploadAttachment(input: {
  postId: string;
  kind: AttachmentKind;
  file: File;
  onProgress: (percent: number) => void;
}, t: Translate = PT) {
  return new Promise<Attachment>((resolve, reject) => {
    const form = new FormData();
    form.append("file", input.file, input.file.name);
    form.append("postId", input.postId);
    form.append("kind", input.kind);
    const request = new XMLHttpRequest();
    request.open("POST", `${serverUrl()}/attachments`);
    request.withCredentials = true;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        input.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onerror = () => reject(new AttachmentError(t("postTools.problems.uploadOffline")));
    request.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(request.responseText);
      } catch {
        // not JSON: the generic message below covers it
      }
      if (request.status === 201) {
        resolve(body as Attachment);
      } else {
        reject(new AttachmentError(messageOf(request.status, body, t)));
      }
    };
    request.send(form);
  });
}

/** Removes one attachment (object and row). 204 on success. */
export async function deleteAttachment(id: string, t: Translate = PT) {
  let response: Response;
  try {
    response = await fetch(`${serverUrl()}/attachments/${id}`, { method: "DELETE", credentials: "include" });
  } catch {
    throw new AttachmentError(t("postTools.problems.removeOffline"));
  }
  if (!response.ok) {
    throw new AttachmentError(messageOf(response.status, await response.json().catch(() => null), t));
  }
}

type Trpc = TRPCOptionsProxy<AppRouter>;

/** The public list of a published post (cover included, so the reader can tell it apart). */
export const publicAttachmentsOptions = (trpc: Trpc, slug: string) => trpc.post.attachments.queryOptions({ slug });

/** The author's list of a post, drafts included. Disabled until the post has an id. */
export const adminAttachmentsOptions = (trpc: Trpc, id: string) => trpc.post.adminAttachments.queryOptions({ id });

export function usePublicAttachments(slug: string) {
  const trpc = useTRPC();
  return useQuery(publicAttachmentsOptions(trpc, slug));
}

export function useAdminAttachments(id: string | null) {
  const trpc = useTRPC();
  return useQuery({ ...adminAttachmentsOptions(trpc, id ?? ""), enabled: Boolean(id) });
}

/** Removing or sending changes the post's attachments and cover: every post query is refreshed. */
export function useAttachmentChanges() {
  const trpc = useTRPC();
  const t = useT();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries(trpc.post.pathFilter());
  return {
    refresh,
    remove: useMutation({
      mutationFn: (id: string) => deleteAttachment(id, t),
      onSuccess: refresh,
    }),
  };
}
