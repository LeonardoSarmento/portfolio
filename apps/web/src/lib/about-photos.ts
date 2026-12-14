import { ABOUT_ALT_MAX, ABOUT_PHOTOS_MAX } from "@portfolio/api/schemas/limits";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AttachmentError, ATTACHMENT_MAX, ACCEPT, isImageName, messageOf, serverUrl, formatSize } from "@/lib/attachments";
import { useTRPC } from "@/utils/trpc";

export { ABOUT_ALT_MAX, ABOUT_PHOTOS_MAX, ACCEPT as PHOTO_ACCEPT };

/** One photo of the About page, as the server returns it (the URL is ready; the object key never reaches the web). */
export type AboutPhoto = { id: string; name: string; alt: string; size: number; url: string };

/** The first problem with a file the author picked, in Portuguese, or null when it may be sent. */
export function photoProblem(file: File): string | null {
  if (!isImageName(file.name)) {
    return `"${file.name}" não é uma imagem. Envie PNG, JPG, WebP ou GIF (SVG não é aceito).`;
  }
  if (file.size === 0) {
    return `"${file.name}" está vazio.`;
  }
  if (file.size > ATTACHMENT_MAX.image) {
    return `"${file.name}" passa do limite de ${formatSize(ATTACHMENT_MAX.image)} para fotos.`;
  }
  return null;
}

/** Sends one photo. Rejects with an AttachmentError whose message is for the author. */
export async function uploadPhoto(file: File): Promise<AboutPhoto> {
  const form = new FormData();
  form.append("file", file, file.name);
  let response: Response;
  try {
    response = await fetch(`${serverUrl()}/about/photos`, { method: "POST", body: form, credentials: "include" });
  } catch {
    throw new AttachmentError("Não foi possível enviar. Verifique a conexão e tente de novo.");
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.status !== 201) {
    throw new AttachmentError(messageOf(response.status, body));
  }
  return body as AboutPhoto;
}

export function useAboutPhotos() {
  const trpc = useTRPC();
  return useQuery(trpc.about.photos.queryOptions());
}

/** Every change refreshes the gallery, for the author's editor and for the page behind it. */
export function useAboutPhotoChanges() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries(trpc.about.pathFilter());
  return {
    refresh,
    upload: useMutation({ mutationFn: uploadPhoto, onSuccess: refresh }),
    setAlt: useMutation(trpc.about.updatePhoto.mutationOptions({ onSuccess: refresh })),
    move: useMutation(trpc.about.movePhoto.mutationOptions({ onSuccess: refresh })),
    remove: useMutation(trpc.about.removePhoto.mutationOptions({ onSuccess: refresh })),
  };
}
