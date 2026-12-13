import { useT } from "@/i18n/react";
import { toast } from "@portfolio/ui/components/toast";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { RefObject } from "react";

import type { Existing } from "@/lib/post-draft";
import { saveErrorMessage } from "@/lib/posts-admin";
import type { usePostMutations } from "@/lib/posts-admin";

type Mutations = Pick<ReturnType<typeof usePostMutations>, "publish" | "unpublish" | "remove">;

/**
 * What the author does with the post as a whole: save, publish, unpublish, delete. Each runs one at
 * a time (`busy` disables the buttons) and moves the address when the post changes place.
 */
export function usePostActions({
  post,
  published,
  slug,
  idRef,
  save,
  signatureRef,
  savedRef,
  markSaved,
  goTo,
  mutations,
}: {
  post: Existing | undefined;
  published: boolean;
  slug: string;
  idRef: RefObject<string | null>;
  save: () => Promise<string | null>;
  signatureRef: RefObject<string>;
  savedRef: RefObject<string>;
  markSaved: (value: string) => void;
  goTo: (move: () => Promise<void>) => Promise<void>;
  mutations: Mutations;
}) {
  const t = useT();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  /** After the first attachments of a new post, the address moves to the post's own, as after a first save. */
  function afterAttachments() {
    const id = idRef.current;
    if (!post && id && signatureRef.current === savedRef.current) {
      void goTo(() => navigate({ to: "/escrever/$id", params: { id }, replace: true }));
    }
  }

  const onSave = () =>
    run(async () => {
      const id = await save();
      if (!id) {return;}
      toast.success(published ? t("editor.changesSaved") : t("editor.draftSaved"));
      // Moving to the new post's own address remounts the form from the server's copy. If more was
      // typed while the save ran, stay: leaving would drop it, and the autosave will take it.
      if (!post && signatureRef.current === savedRef.current) {
        await goTo(() => navigate({ to: "/escrever/$id", params: { id }, replace: true }));
      }
    });

  const onPublish = () =>
    run(async () => {
      const id = await save();
      if (!id) {return;}
      try {
        await mutations.publish.mutateAsync({ id });
        toast.success(t("editor.published"));
        // The server trims the slug; so must the address.
        const toThePost = () => navigate({ to: "/posts/$slug", params: { slug: slug.trim() }, search: {} });
        // Text typed while the request ran is not published: leaving must still ask, not drop it.
        if (signatureRef.current === savedRef.current) {
          await goTo(toThePost);
        } else {
          await toThePost();
        }
      } catch (error) {
        toast.error(saveErrorMessage(error, t));
      }
    });

  const onUnpublish = () =>
    run(async () => {
      if (!idRef.current) {return;}
      try {
        await mutations.unpublish.mutateAsync({ id: idRef.current });
        toast.success(t("editor.unpublished"));
      } catch (error) {
        toast.error(saveErrorMessage(error, t));
      }
    });

  const onDelete = () =>
    run(async () => {
      if (!idRef.current) {return;}
      try {
        await mutations.remove.mutateAsync({ id: idRef.current });
        toast.success(t("editor.deleted"));
        // Nothing left to protect: do not ask about unsaved changes of a deleted post.
        markSaved(signatureRef.current);
        await goTo(() => navigate({ to: "/rascunhos" }));
      } catch (error) {
        toast.error(saveErrorMessage(error, t));
      }
    });

  return { busy, onSave, onPublish, onUnpublish, onDelete, afterAttachments };
}
