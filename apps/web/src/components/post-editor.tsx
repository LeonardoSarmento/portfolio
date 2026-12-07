import { postInput, slugify } from "@portfolio/api/schemas/post";
import type { PostInput } from "@portfolio/api/schemas/post";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";
import { toast } from "@portfolio/ui/components/toast";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import { Suspense, lazy, useEffect, useRef, useState } from "react";

import { MarkdownBody } from "@/components/markdown";
import { saveErrorMessage, usePostMutations } from "@/lib/posts-admin";

// The editor brings Tiptap and ProseMirror: load it only on these screens, not on the public site.
const RichTextEditor = lazy(() =>
  import("@portfolio/ui/components/rich-text-editor").then((module) => ({ default: module.RichTextEditor })),
);

/** A draft is saved on its own this long after the last keystroke. */
const AUTOSAVE_MS = 2000;

type Existing = {
  id: string;
  slug: string;
  subject: string;
  body: string;
  labels: Array<string>;
  status: "draft" | "published";
};

type Field = "slug" | "subject" | "body" | "labels";
type FieldErrors = Partial<Record<Field, string>>;
type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: Date; auto: boolean }
  | { kind: "failed"; message: string };

const FIELDS: ReadonlyArray<Field> = ["subject", "slug", "labels", "body"];

/** Labels are typed as "a, b, c"; the server schema normalizes case and duplicates. */
const splitLabels = (text: string) =>
  text
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean);

const clock = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

// Writes a post: a visual editor over Markdown, with the Markdown mode and a live preview a click
// away. A draft saves itself; a published post is only changed by an explicit save, because every
// save of it is live. Leaving with unsaved changes asks first.

export function PostEditor({ post }: { post?: Existing }) {
  const navigate = useNavigate();
  const { create, update, publish, unpublish, remove } = usePostMutations();

  const [subject, setSubject] = useState(post?.subject ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  // Until the author types in the slug field, it follows the subject.
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [body, setBody] = useState(post?.body ?? "");
  const [labels, setLabels] = useState(post?.labels.join(", ") ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });

  const published = post?.status === "published";
  const slugChanged = published && slug !== post?.slug;

  /** What is on screen, as one string: equal to `savedSignature` means nothing is unsaved. */
  const signature = JSON.stringify([subject, slug, labels, body]);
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
  const leaving = useRef(false);

  const markSaved = (value: string) => {
    savedRef.current = value;
    setSavedSignature(value);
  };

  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  // The editor's own moves (after a save, a publish, a delete) are never the "leaving" to warn about.
  const selfNavigating = useRef(false);
  async function goTo(move: () => Promise<void>) {
    selfNavigating.current = true;
    try {
      await move();
    } finally {
      selfNavigating.current = false;
    }
  }

  const blocker = useBlocker({
    shouldBlockFn: () => !selfNavigating.current && signatureRef.current !== savedRef.current,
    enableBeforeUnload: () => signatureRef.current !== savedRef.current,
    withResolver: true,
  });

  /** The server's own schema, applied to the form. Returns the input, or the errors by field. */
  function validate() {
    const parsed = postInput.safeParse({ slug, subject, body, labels: splitLabels(labels) });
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
        await update.mutateAsync({ ...input, id: idRef.current });
      } else {
        const created = await create.mutateAsync(input);
        idRef.current = created.id;
      }
      // What was saved is what was on screen when the save started; typing since then stays unsaved.
      markSaved(atSignature);
      return idRef.current;
    });
    queue.current = run.catch(() => undefined);
    return run;
  }

  function showFailure(error: unknown, quiet = false) {
    const message = saveErrorMessage(error);
    if (message.includes("endereço")) {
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
    const parsed = postInput.safeParse({ slug, subject, body, labels: splitLabels(labels) });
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

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  const onSave = () =>
    run(async () => {
      const id = await save();
      if (!id) {return;}
      toast.success(published ? "Alterações salvas" : "Rascunho salvo");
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
        await publish.mutateAsync({ id });
        toast.success("Post publicado");
        // The server trims the slug; so must the address.
        const toThePost = () => navigate({ to: "/posts/$slug", params: { slug: slug.trim() }, search: {} });
        // Text typed while the request ran is not published: leaving must still ask, not drop it.
        if (signatureRef.current === savedRef.current) {
          await goTo(toThePost);
        } else {
          await toThePost();
        }
      } catch (error) {
        toast.error(saveErrorMessage(error));
      }
    });

  const onUnpublish = () =>
    run(async () => {
      if (!idRef.current) {return;}
      try {
        await unpublish.mutateAsync({ id: idRef.current });
        toast.success("Post voltou a ser rascunho");
      } catch (error) {
        toast.error(saveErrorMessage(error));
      }
    });

  const onDelete = () =>
    run(async () => {
      if (!idRef.current) {return;}
      try {
        await remove.mutateAsync({ id: idRef.current });
        toast.success("Post excluído");
        // Nothing left to protect: do not ask about unsaved changes of a deleted post.
        markSaved(signatureRef.current);
        await goTo(() => navigate({ to: "/rascunhos" }));
      } catch (error) {
        toast.error(saveErrorMessage(error));
      }
    });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void onSave();
      }}
      className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{post ? "Editar post" : "Novo post"}</h1>
        <span className="rounded bg-muted px-2 py-0.5 text-xs" data-testid="status">
          {published ? "Publicado" : "Rascunho"}
        </span>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="subject">Assunto</Label>
          <Input
            id="subject"
            name="subject"
            value={subject}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? "subject-error" : undefined}
            onChange={(event) => {
              setSubject(event.target.value);
              clearError("subject");
              if (!slugTouched) {
                setSlug(slugify(event.target.value));
                clearError("slug");
              }
            }}
          />
          {errors.subject ? (
            <p id="subject-error" role="alert" className="text-sm text-red-500">
              {errors.subject}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="slug">Endereço (/posts/…)</Label>
          <Input
            id="slug"
            name="slug"
            value={slug}
            aria-invalid={Boolean(errors.slug)}
            aria-describedby={errors.slug ? "slug-error" : undefined}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value);
              clearError("slug");
            }}
          />
          {slugChanged ? (
            <p className="text-sm text-amber-500">
              Mudar o endereço de um post publicado quebra os links já compartilhados: eles passam a
              dar 404.
            </p>
          ) : null}
          {errors.slug ? (
            <p id="slug-error" role="alert" className="text-sm text-red-500">
              {errors.slug}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="labels">Labels (separadas por vírgula)</Label>
        <Input
          id="labels"
          name="labels"
          value={labels}
          aria-invalid={Boolean(errors.labels)}
          aria-describedby={errors.labels ? "labels-error" : undefined}
          onChange={(event) => {
            setLabels(event.target.value);
            clearError("labels");
          }}
        />
        {errors.labels ? (
          <p id="labels-error" role="alert" className="text-sm text-red-500">
            {errors.labels}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Carregando o editor…</p>}>
          <RichTextEditor
            id="body"
            label="Texto do post"
            value={body}
            invalid={Boolean(errors.body)}
            describedBy={errors.body ? "body-error" : undefined}
            onValueChange={(next) => {
              setBody(next);
              clearError("body");
            }}
            renderPreview={(markdown) => <MarkdownBody>{markdown}</MarkdownBody>}
          />
        </Suspense>
        {errors.body ? (
          <p id="body-error" role="alert" className="text-sm text-red-500">
            {errors.body}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          disabled={busy}
          data-agent-confirm={published ? "Atualiza o post que está no ar, visível a qualquer visitante" : undefined}
        >
          {published ? "Salvar alterações" : "Salvar rascunho"}
        </Button>
        {published ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            data-agent-confirm="Tira o post do ar: visitantes deixam de vê-lo"
            onClick={() => void onUnpublish()}
          >
            Despublicar
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            data-agent-confirm="Publica o post no site para qualquer visitante"
            onClick={() => void onPublish()}
          >
            Publicar
          </Button>
        )}
        {post ? (
          confirmingDelete ? (
            <>
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                data-agent-confirm="Exclui o post definitivamente"
                onClick={() => void onDelete()}
              >
                Confirmar exclusão
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
                Cancelar
              </Button>
            </>
          ) : (
            <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(true)}>
              Excluir
            </Button>
          )
        ) : null}
        <p role="status" aria-live="polite" data-testid="save-status" className="text-xs text-muted-foreground">
          {saveState.kind === "saving"
            ? "Salvando…"
            : saveState.kind === "failed"
              ? saveState.message
              : dirty
                ? published
                  ? "Alterações não salvas. Este post está no ar: salve para atualizá-lo."
                  : "Alterações não salvas"
                : saveState.kind === "saved"
                  ? saveState.auto
                    ? `Salvo automaticamente às ${clock.format(saveState.at)}`
                    : "Salvo"
                  : ""}
        </p>
      </div>

      <AlertDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open && !leaving.current) {blocker.reset?.();}
        }}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent className="fixed top-1/2 left-1/2 w-80 -translate-x-1/2 -translate-y-1/2 space-y-3 rounded-md border bg-popover p-4 text-sm shadow-md">
          <AlertDialogTitle className="font-semibold">Sair sem salvar?</AlertDialogTitle>
          <AlertDialogDescription>
            Há alterações que ainda não foram salvas. Se você sair agora, elas serão perdidas.
          </AlertDialogDescription>
          <div className="flex justify-end gap-2">
            <AlertDialogClose className="rounded-md border px-3 py-1" onClick={() => blocker.reset?.()}>
              Continuar editando
            </AlertDialogClose>
            <AlertDialogClose
              value="confirm"
              className="rounded-md bg-destructive/10 px-3 py-1 text-destructive"
              data-agent-confirm="Descarta as alterações não salvas deste post"
              onClick={() => {
                leaving.current = true;
                blocker.proceed?.();
              }}
            >
              Sair sem salvar
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
