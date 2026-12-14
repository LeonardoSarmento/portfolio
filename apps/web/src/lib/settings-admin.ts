import { useMutation, useQueryClient } from "@tanstack/react-query";

import { AttachmentError, messageOf, serverUrl } from "@/lib/attachments";
import { useTRPC } from "@/utils/trpc";

/** Sends the cropped portrait (a square JPEG made in the browser). Rejects with a message for the author. */
export async function uploadAvatar(blob: Blob): Promise<string> {
  const form = new FormData();
  form.append("file", blob, "avatar.jpg");
  let response: Response;
  try {
    response = await fetch(`${serverUrl()}/settings/avatar`, { method: "POST", body: form, credentials: "include" });
  } catch {
    throw new AttachmentError("Não foi possível enviar. Verifique a conexão e tente de novo.");
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.status !== 201) {
    throw new AttachmentError(messageOf(response.status, body));
  }
  return (body as { url: string }).url;
}

/** Every change refreshes the settings, for this screen and for every screen that draws from them. */
export function useSettingsChanges() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries(trpc.settings.pathFilter());
  return {
    save: useMutation(trpc.settings.save.mutationOptions({ onSuccess: refresh })),
    upload: useMutation({ mutationFn: uploadAvatar, onSuccess: refresh }),
    removeAvatar: useMutation(trpc.settings.removeAvatar.mutationOptions({ onSuccess: refresh })),
  };
}
