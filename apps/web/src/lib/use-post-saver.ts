import { useT } from "@/i18n/react";
import { postInput } from "@portfolio/api/schemas/post";
import type { PostInput } from "@portfolio/api/schemas/post";
import { toast } from "@portfolio/ui/components/toast";
import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { draftSignature, FIELDS } from "@/lib/post-draft";
import type { Existing, FieldErrors, SaveState } from "@/lib/post-draft";
import { isSlugTaken, saveErrorMessage } from "@/lib/posts-admin";
import type { usePostMutations } from "@/lib/posts-admin";

/** A draft is saved on its own this long after the last keystroke. */
const AUTOSAVE_MS = 2000;

type Mutations = Pick<ReturnType<typeof usePostMutations>, "create" | "update">;

/**
 * Saves the post: the first save creates it, later ones update it, one at a time. Owns the id, the
 * saved signature, the save state, validation, and the autosave of a draft. A published post is
 * never autosaved.
 */
export function usePostSaver({
  post,
  published,
  subject,
  slug,
  body,
  labelList,
  mutations,
  setErrors,
}: {
  post: Existing | undefined;
  published: boolean;
  subject: string;
  slug: string;
  body: string;
  labelList: Array<string>;
  mutations: Mutations;
  setErrors: Dispatch<SetStateAction<FieldErrors>>;
}) {
  const t = useT();
  const [postId, setPostId] = useState<string | null>(post?.id ?? null);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });

  const signature = draftSignature(subject, slug, labelList, body);
  const [savedSignature, setSavedSignature] = useState(signature);
  const dirty = signature !== savedSignature;
  // The blocker and the timers read these, not the state of the render that created them.
  const signatureRef = useRef(signature);
  useEffect(() => {
    signatureRef.current = signature;
  }, [signature]);
  const savedRef = useRef(signature);
  const idRef = useRef<string | null>(post?.id ?? null);
  // One save at a time: an autosave and a click on Save must not both create the post.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const markSaved = (value: string) => {
    savedRef.current = value;
    setSavedSignature(value);
  };

  /** The server's own schema, applied to the form. Returns the input, or the errors by field. */
  function validate() {
    const parsed = postInput.safeParse({ slug, subject, body, labels: labelList });
    if (parsed.success) {
      return { input: parsed.data, errors: {} as FieldErrors };
    }
    const next: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "slug" || field === "subject" || field === "body" || field === "labels") {
        next[field] ??= issue.message;
      }
    }
    return { input: null, errors: next };
  }

  /** Creates the post the first time and updates it afterwards. Runs one at a time. */
  function persist(input: PostInput, atSignature: string) {
    const run = queue.current.then(async () => {
      if (idRef.current) {
        await mutations.update.mutateAsync({ ...input, id: idRef.current });
      } else {
        const created = await mutations.create.mutateAsync(input);
        idRef.current = created.id;
        setPostId(created.id);
      }
      // What was saved is what was on screen when the save started; typing since then stays unsaved.
      markSaved(atSignature);
      return idRef.current;
    });
    queue.current = run.catch(() => undefined);
    return run;
  }

  function showFailure(error: unknown, quiet = false) {
    const message = saveErrorMessage(error, t);
    if (isSlugTaken(error)) {
      setErrors({ slug: message });
      if (!quiet) {document.getElementById("slug")?.focus();}
    }
    setSaveState({ kind: "failed", message });
    if (!quiet) {toast.error(message);}
  }

  /** The author asked: validate, show errors, save. Returns the post id, or null. */
  async function save() {
    const { input, errors: found } = validate();
    setErrors(found);
    if (!input) {
      const first = FIELDS.find((field) => found[field]);
      if (first) {document.getElementById(first)?.focus();}
      return null;
    }
    setSaveState({ kind: "saving" });
    try {
      const id = await persist(input, signatureRef.current);
      setSaveState({ kind: "saved", at: new Date(), auto: false });
      return id;
    } catch (error) {
      showFailure(error);
      return null;
    }
  }

  // A draft saves itself once it is valid and has been still for a moment. A published post never
  // does: its saves are live, so they stay an explicit act.
  useEffect(() => {
    if (published || signature === savedRef.current) {
      return;
    }
    const parsed = postInput.safeParse({ slug, subject, body, labels: labelList });
    if (!parsed.success) {
      return;
    }
    const timer = setTimeout(() => {
      setSaveState({ kind: "saving" });
      persist(parsed.data, signature).then(
        () => setSaveState({ kind: "saved", at: new Date(), auto: true }),
        (error) => showFailure(error, true),
      );
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
    // `persist` and `showFailure` close over refs and setters only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, published]);

  /**
   * Attachments need the post's id. A new post is saved as a draft first, and the author is told
   * why; returns null when the draft cannot be saved yet (the form shows what is missing).
   */
  async function ensureSaved() {
    if (idRef.current) {
      return idRef.current;
    }
    const id = await save();
    if (id) {
      toast.success(t("editor.draftSavedForFile"));
    }
    return id;
  }

  return {
    postId,
    dirty,
    saveState,
    setSaveState,
    markSaved,
    signatureRef,
    savedRef,
    idRef,
    save,
    ensureSaved,
  };
}
