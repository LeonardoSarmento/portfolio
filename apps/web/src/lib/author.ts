import { useQuery } from "@tanstack/react-query";

import { authClient } from "@/lib/auth-client";
import { usePreviewAsVisitor } from "@/lib/view-as";
import { useTRPCClient } from "@/utils/trpc";

/**
 * Whether the signed-in account is the site's author, by the server's policy (`me`), not by having a
 * session: any other account would have one too. False for visitors, while loading, and on error, so
 * author-only UI is never drawn by default.
 */
export function useIsRealAuthor() {
  const { data: session } = authClient.useSession();
  const client = useTRPCClient();
  // The account is part of the key, so signing in as someone else never shows the previous answer.
  const me = useQuery({ queryKey: ["me", session?.user.id], queryFn: () => client.me.query(), enabled: Boolean(session), staleTime: 60_000 });
  return Boolean(session) && me.data?.author === true;
}

/**
 * What to draw: author-only controls (Escrever, Rascunhos, Mensagens, Painel, Editar, Editar fotos...).
 * `author` is true only for the real author who is not previewing the site as a visitor; `canPreview`
 * is true for the real author, who alone sees the "Ver como" switch.
 */
export function useAuthorAccess() {
  const real = useIsRealAuthor();
  const previewing = usePreviewAsVisitor();
  return { author: real && !previewing, canPreview: real };
}
