import { postInput, slugify } from "@portfolio/api/schemas/post";
import type { PostInput } from "@portfolio/api/schemas/post";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";
import { toast } from "@portfolio/ui/components/toast";
import { Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import { Suspense, lazy, useEffect, useRef, useState } from "react";

import { AttachmentsField, CoverField } from "@/components/post-attachments";
import { BotAvatar } from "@/components/bot-avatar";
import { BottomSheet } from "@/components/bottom-sheet";
import { MarkdownBody } from "@/components/markdown";
import { PathIcon } from "@/components/path-icon";
import { VersionsSheet } from "@/components/versions-sheet";
import { markSeen, useIsPhone, useSeen } from "@/lib/first-visit";
import { LABEL_COLORS } from "@/lib/mock";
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

type Mode = "visual" | "markdown" | "preview";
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

/** The labels so far plus new ones, without repeating one that differs only by case. */
function addLabels(current: Array<string>, added: Array<string>) {
  const seen = new Set(current.map((label) => label.toLowerCase()));
  return [...current, ...added.filter((label) => !seen.has(label.toLowerCase()) && seen.add(label.toLowerCase()))];
}

const clock = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

// Writes a post: a visual editor over Markdown, with the Markdown mode and a live preview a click
// away. A draft saves itself; a published post is only changed by an explicit save, because every
// save of it is live. Leaving with unsaved changes asks first.

export function PostEditor({ post, initialSubject }: { post?: Existing; initialSubject?: string }) {
  const navigate = useNavigate();
  const { create, update, publish, unpublish, remove } = usePostMutations();

  const [subject, setSubject] = useState(post?.subject ?? initialSubject ?? "");
  const [slug, setSlug] = useState(post?.slug ?? slugify(initialSubject ?? ""));
  // Until the author types in the slug field, it follows the subject.
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [body, setBody] = useState(post?.body ?? "");
  // The labels already turned into chips, and the text being typed for the next one.
  const [labels, setLabels] = useState(post?.labels ?? []);
  const [labelDraft, setLabelDraft] = useState("");
  const tipsSeen = useSeen("editor-tips");
  // The cover and attachments live in the side panel on a desktop and under the text on a phone: rendered once, never both.
  const phone = useIsPhone();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [mode, setMode] = useState<Mode>("visual");
  const [versions, setVersions] = useState(false);
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  const published = post?.status === "published";
  const slugChanged = published && slug !== post?.slug;

  // What counts as the post's labels: the chips plus what is typed and not yet committed.
  const labelList = addLabels(labels, splitLabels(labelDraft));

  /** What is on screen, as one string: equal to `savedSignature` means nothing is unsaved. */
  const signature = JSON.stringify([subject, slug, labelList.join(", "), body]);
  const [savedSignature, setSavedSignature] = useState(signature);
  const dirty = signature !== savedSignature;
  // The blocker and the timers read these, not the state of the render that created them.
  const signatureRef = useRef(signature);
  useEffect(() => {
    signatureRef.current = signature;
  }, [signature]);
  const savedRef = useRef(signature);
  const idRef = useRef<string | null>(post?.id ?? null);
  // The id as state too: attachments and the history need it on screen, and a new post gets it on its first save.
  const [postId, setPostId] = useState<string | null>(post?.id ?? null);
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
        await update.mutateAsync({ ...input, id: idRef.current });
      } else {
        const created = await create.mutateAsync(input);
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
      toast.success("Rascunho salvo: o anexo fica com ele");
    }
    return id;
  }

  /** After the first attachments of a new post, the address moves to the post's own, as after a first save. */
  function afterAttachments() {
    const id = idRef.current;
    if (!post && id && signatureRef.current === savedRef.current) {
      void goTo(() => navigate({ to: "/escrever/$id", params: { id }, replace: true }));
    }
  }

  /** A restored version becomes the text on the form; the server already holds it, so it counts as saved. */
  function applyVersion(version: { subject: string; slug: string; labels: Array<string>; body: string }) {
    setSubject(version.subject);
    setSlug(version.slug);
    setSlugTouched(true);
    setBody(version.body);
    setLabels(version.labels);
    setLabelDraft("");
    setErrors({});
    markSaved(JSON.stringify([version.subject, version.slug, version.labels.join(", "), version.body]));
    setSaveState({ kind: "saved", at: new Date(), auto: false });
  }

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

  const barButton = "h-9 shrink-0 rounded-lg px-3.5 text-[13px] active:scale-[0.97]";
  const commitDraft = () => {
    if (labelDraft.trim()) {
      setLabels(labelList);
      setLabelDraft("");
    }
  };
  const onLabelValue = (next: string, details: { source?: string }) => {
    // An agent that sets the field means the whole list, not one more label.
    const base = details.source === "agent" ? [] : labels;
    const parts = next.split(",");
    const typed = parts.pop() ?? "";
    // A comma closes a label: what came before it becomes a chip.
    if (parts.length > 0 || base !== labels) {
      setLabels(addLabels(base, splitLabels(parts.join(","))));
    }
    setLabelDraft(typed.replace(/^\s+/, ""));
    clearError("labels");
  };
  const onLabelKey = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && labelDraft.trim()) {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Backspace" && !event.repeat && !labelDraft && labels.length > 0) {
      setLabels(labels.slice(0, -1));
    }
  };
  const subjectBlock = (
    <div className="mx-auto w-full max-w-[660px] px-5 pt-4 md:px-0 md:pt-9">
      <Label htmlFor="subject" className="sr-only">Assunto</Label>
      <Input
        id="subject"
        name="subject"
        value={subject}
        placeholder="Assunto do e-mail"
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
        className="font-display border-line placeholder:text-faint h-auto w-full rounded-none border-0 border-b bg-transparent px-0 pt-0 pb-4 text-[26px] dark:bg-transparent leading-tight font-extrabold text-foreground shadow-none ring-0 outline-none focus-visible:ring-0 md:text-[34px]"
      />
      {errors.subject ? <p id="subject-error" role="alert" className="text-destructive pt-1 text-sm">{errors.subject}</p> : null}
      {/* Phone: the labels sit under the title as dots and words (board 29); the desktop has the field in the side panel. */}
      <div className="flex flex-wrap items-center gap-x-3.5 pt-3 text-xs text-dim md:hidden">
        {labelList.map((l, i) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ background: LABEL_COLORS[i % LABEL_COLORS.length] }} />{l}
            <button type="button" aria-label={`Remover a label ${l}`} onClick={() => setLabels(labels.filter((x) => x !== l))} className="-mr-1 flex size-6 items-center justify-center text-dim">×</button>
          </span>
        ))}
        <Input
          id="labels-phone"
          name="labels-phone"
          aria-label="Adicionar label"
          value={labelDraft}
          placeholder="+ label"
          enterKeyHint="done"
          onValueChange={onLabelValue}
          onKeyDown={onLabelKey}
          onBlur={commitDraft}
          className="placeholder:text-signal-soft h-11 w-24 rounded-none border-0 bg-transparent p-0 text-base shadow-none ring-0 outline-none focus-visible:ring-0 dark:bg-transparent md:text-base"
        />
      </div>
    </div>
  );
  const modes: Array<[Mode, string]> = [["visual", "Editar"], ["markdown", "Markdown"], ["preview", "Prévia"]];
  const fld = "bg-field-2 dark:bg-field-2 border-line-2 text-foreground h-auto w-full rounded-lg border px-2.5 py-2 text-[13px] outline-none focus-visible:border-signal md:text-[13px]";
  const lbl = "text-faint mb-1.5 block text-[11px] tracking-[0.06em] uppercase";
  /** The short state of the phone bar: "salvo agora", "não salvo"… */
  const phoneSaved =
    saveState.kind === "saving"
      ? "salvando…"
      : dirty
        ? "não salvo"
        : saveState.kind === "saved"
          ? saveState.auto ? `salvo às ${clock.format(saveState.at)}` : "salvo agora"
          : "sem alterações";
  const saveText =
    saveState.kind === "saving"
      ? "Salvando…"
      : saveState.kind === "failed"
        ? saveState.message
        : dirty
          ? published ? "Alterações não salvas. Este post está no ar: salve para atualizá-lo." : "Alterações não salvas"
          : saveState.kind === "saved"
            ? saveState.auto ? `Salvo automaticamente às ${clock.format(saveState.at)}` : "Salvo"
            : "Sem alterações";

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void onSave();
      }}
      className="font-ui flex h-full min-h-0 flex-col text-sm"
    >
      {/* Phone (board 29 and 30): a slim bar with close, the state and Publicar; the desktop has its own header. */}
      <header className="border-line flex items-center gap-1 border-b px-2 py-2.5 md:hidden">
        <Link to="/rascunhos" aria-label="Fechar o editor" className="flex size-11 items-center justify-center rounded-xl active:scale-[0.97]"><PathIcon d="M6 6l12 12M18 6L6 18" size={22} strokeWidth={2} /></Link>
        <span role="status" aria-live="polite" className={`flex min-w-0 flex-1 items-center gap-1.5 text-[13px] ${saveState.kind === "failed" ? "text-[#f87171]" : "text-dim"}`}>
          {saveState.kind === "failed" ? <PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v5M12 16.5v.5" size={15} strokeWidth={2} /> : <i aria-hidden="true" className={`size-1.5 flex-none rounded-full ${published ? "bg-signal" : "bg-[#fbbf24]"}`} />}
          <span className="truncate">{saveState.kind === "failed" ? "Não salvou" : `${published ? "Publicado" : "Rascunho"} · ${phoneSaved}`}</span>
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => (published ? void onSave() : setConfirmingPublish(true))}
          className="bg-cta h-10 rounded-[10px] px-4 text-sm font-semibold text-white active:scale-[0.97] disabled:opacity-50"
        >
          {published ? "Salvar" : "Publicar"}
        </button>
      </header>
      {saveState.kind === "failed" ? (
        <div role="alert" className="mx-4 mt-3 flex items-center gap-3 rounded-xl border border-[#7f1d1d] bg-[#220d0d] px-3.5 py-3 text-[13px] leading-snug text-[#fecaca] md:hidden">
          <span className="min-w-0 flex-1">{saveState.message}</span>
          <button type="button" onClick={() => void onSave()} className="h-9 flex-none rounded-lg border border-[#7f1d1d] px-3 font-semibold active:scale-[0.97]">Tentar de novo</button>
        </div>
      ) : null}
      {tipsSeen ? null : (
        <div role="note" data-testid="editor-tips" className="border-callout-line bg-callout text-signal-softer flex items-center max-md:hidden gap-3 border-b px-5 py-2 text-xs">
          <span className="min-w-0 flex-1 leading-normal">
            <b className="font-semibold">Dicas.</b>{" "}
            <kbd className="font-ui">Ctrl B</kbd> negrito · <kbd className="font-ui">Ctrl I</kbd> itálico · <kbd className="font-ui">Ctrl E</kbd> código · <kbd className="font-ui">/</kbd> no começo da linha insere blocos · o rascunho salva sozinho 2 s depois que você para de digitar.
          </span>
          <button type="button" onClick={() => markSeen("editor-tips")} className="border-callout-line shrink-0 rounded-md border px-2.5 py-1 hover:bg-white/5">Entendi</button>
        </div>
      )}
      <header className="border-line flex flex-wrap items-center gap-2.5 border-b px-5 py-2.5 max-md:hidden lg:flex-nowrap lg:overflow-hidden">
        <Link to="/rascunhos" className="text-dim shrink-0 text-[13px] hover:underline">Rascunhos</Link>
        <span aria-hidden="true" className="text-dim shrink-0 max-xl:hidden">/</span>
        <span className="max-w-[14rem] max-xl:hidden min-w-[3rem] shrink truncate text-[13px]" title={subject}>{subject || (post ? "Sem título" : "Novo post")}</span>
        <span title="Só o autor logado vê o editor e os rascunhos" className="border-line-2 text-dim ml-1.5 inline-flex shrink-0 items-center max-xl:hidden gap-1.5 rounded-full border px-2 py-0.5 text-[11px] whitespace-nowrap">
          <PathIcon d="M5 11h14v9H5zM8 11V8a4 4 0 018 0v3" size={11} strokeWidth={2} /><span className="max-2xl:sr-only">só autor</span>
        </span>
        <span className="border-line-2 text-dim ml-2 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-xs whitespace-nowrap">
          <span className="max-xl:hidden"><BotAvatar size={18} still /></span>
          <span role="status" aria-live="polite" data-testid="save-status" className="max-w-[13rem] truncate max-xl:max-w-[8rem]" title={saveText}>{saveText}</span>
          <button
            type="button"
            onClick={() => setVersions(true)}
            disabled={!postId}
            title={postId ? "Ver histórico de versões" : "Salve o rascunho antes: o histórico começa no primeiro salvamento"}
            className="hover:text-foreground shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
          >
            · Histórico
          </button>
        </span>
        <span className="min-w-0 flex-1" />
        <ToggleGroup
          aria-label="Modo de edição"
          deselectable={false}
          value={[mode]}
          onValueChange={([next]) => next && setMode(next as Mode)}
          className="bg-field-2 border-line-2 relative flex shrink-0 rounded-[10px] border p-[3px]"
        >
          <span data-pill aria-hidden="true" className="bg-line absolute top-[3px] left-[3px] h-[30px] w-[88px] rounded-[7px] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)]" style={{ transform: `translateX(${modes.findIndex(([m]) => m === mode) * 88}px)` }} />
          {modes.map(([m, text]) => (
            <Toggle key={m} value={m} aria-label={text} className={`relative h-[30px] w-[88px] rounded-[7px] bg-transparent text-[13px] ${mode === m ? "text-foreground" : "text-dim"}`}>{text}</Toggle>
          ))}
        </ToggleGroup>
        <Button
          type="submit"
          variant="outline"
          disabled={busy}
          data-agent-confirm={published ? "Atualiza o post que está no ar, visível a qualquer visitante" : undefined}
          className={`${barButton} border-line-3 bg-transparent`}
        >
          {published ? "Salvar alterações" : "Salvar rascunho"}
        </Button>
        {published ? (
          <Button type="button" disabled={busy} data-agent-confirm="Tira o post do ar: visitantes deixam de vê-lo" onClick={() => void onUnpublish()} className={`${barButton} bg-cta px-4 font-semibold text-white hover:bg-cta/90`}>Despublicar</Button>
        ) : (
          <Button type="button" disabled={busy} data-agent-confirm="Publica o post no site para qualquer visitante" onClick={() => void onPublish()} className={`${barButton} bg-cta px-4 font-semibold text-white hover:bg-cta/90`}>Publicar</Button>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-visible">
        <section aria-label="Documento" className="flex min-w-0 flex-none flex-col lg:flex-1 lg:overflow-y-auto">
          {/* The subject is part of the post in every mode; in the visual mode the editor places it under its toolbar. */}
          {mode === "visual" ? null : subjectBlock}
          <Suspense fallback={<>{mode === "visual" ? subjectBlock : null}<p className="text-dim px-5 py-6 text-sm">Carregando o editor…</p></>}>
            <RichTextEditor
              design
              mode={mode}
              onModeChange={setMode}
              hideModeSwitch
              id="body"
              label="Texto do post"
              value={body}
              invalid={Boolean(errors.body)}
              describedBy={errors.body ? "body-error" : undefined}
              onValueChange={(next) => {
                setBody(next);
                clearError("body");
              }}
              beforeContent={mode === "visual" ? subjectBlock : undefined}
              renderPreview={(markdown) => (
                <>
                  <h1 className="font-display m-0 mb-3 text-[28px] font-extrabold">{subject || "Sem título"}</h1>
                  <div className="text-dim mb-5 text-xs">Leonardo Sarmento · para: você</div>
                  <MarkdownBody variant="inbox">{markdown}</MarkdownBody>
                </>
              )}
            />
          </Suspense>
          {errors.body ? <p id="body-error" role="alert" className="text-destructive mx-auto w-full max-w-[660px] px-5 pb-6 text-sm">{errors.body}</p> : null}
        </section>

        {phone ? (
          <section aria-label="Capa e anexos" data-testid="phone-attachments" className="border-line flex flex-none flex-col gap-[18px] border-t px-5 pt-5 pb-28">
            <CoverField postId={postId} ensureId={ensureSaved} />
            <AttachmentsField postId={postId} ensureId={ensureSaved} onIdle={afterAttachments} />
          </section>
        ) : null}

        <aside aria-label="Detalhes do e-mail" className="border-line flex w-full max-md:hidden flex-none flex-col gap-[18px] border-t bg-[#0d0d0d] px-[18px] pt-[18px] pb-7 lg:w-[320px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <div className="font-display text-[15px] font-extrabold">Detalhes do e-mail</div>
          <div>
            <span className={lbl}>Status</span>
            <span className="sr-only" data-testid="status">{published ? "Publicado" : "Rascunho"}</span>
            <div className="bg-field-2 border-line-2 flex gap-0.5 rounded-[10px] border p-[3px] text-[13px]" aria-hidden="true">
              <span className={`flex-1 rounded-[7px] py-1.5 text-center ${published ? "text-dim" : "bg-line"}`}>Rascunho</span>
              <span title="Agendamento em breve" className="text-dim flex-1 py-1.5 text-center">Agendado</span>
              <span className={`flex-1 rounded-[7px] py-1.5 text-center ${published ? "bg-line" : "text-dim"}`}>Publicado</span>
            </div>
          </div>
          <div><span className={lbl}>De → Para</span><div className={fld}>Leonardo Sarmento → Todos os leitores</div></div>
          <div>
            <Label htmlFor="slug" className={lbl}>Endereço (slug)</Label>
            <div className="relative">
              <span aria-hidden="true" className="text-dim pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[13px]">/posts/</span>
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
                className={`${fld} pl-[3.6rem]`}
              />
            </div>
            {slugChanged ? <p className="pt-1 text-xs text-amber-500">Mudar o endereço de um post publicado quebra os links já compartilhados: eles passam a dar 404.</p> : null}
            {errors.slug ? <p id="slug-error" role="alert" className="text-destructive pt-1 text-xs">{errors.slug}</p> : null}
          </div>
          <div><span className={lbl}>Data de envio</span><div className={fld}>{new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" }).format(new Date())} · agora</div></div>
          <div>
            <Label htmlFor="labels" className={lbl}>Labels (separadas por vírgula)</Label>
            <div
              className={`${fld} flex cursor-text flex-wrap items-center gap-1.5 focus-within:border-signal`}
              onClick={(event) => (event.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}
            >
              {labels.map((l) => (
                <span key={l} className="border-line-3 text-soft inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-1 pl-2.5 text-xs">
                  {l}
                  <button type="button" aria-label={`Remover a label ${l}`} onClick={() => setLabels(labels.filter((x) => x !== l))} className="text-dim hover:text-foreground flex size-4 items-center justify-center rounded-full">×</button>
                </span>
              ))}
              <Input
                id="labels"
                name="labels"
                aria-invalid={Boolean(errors.labels)}
                value={labelDraft}
                placeholder={labels.length === 0 ? "ex.: notas, stack" : ""}
                aria-describedby={errors.labels ? "labels-error" : undefined}
                onValueChange={onLabelValue}
                onKeyDown={onLabelKey}
                onBlur={commitDraft}
                className="placeholder:text-faint h-auto min-w-[6rem] flex-1 rounded-none border-0 bg-transparent p-0 text-[13px] shadow-none ring-0 outline-none focus-visible:ring-0 dark:bg-transparent md:text-[13px]"
              />
            </div>
            {errors.labels ? <p id="labels-error" role="alert" className="text-destructive pt-1 text-xs">{errors.labels}</p> : null}
          </div>
          {phone ? null : <CoverField postId={postId} ensureId={ensureSaved} />}
          <div>
            <span className={lbl}>Prévia na lista <span className="float-right tracking-normal">{Math.min(body.replaceAll(/\s+/g, " ").trim().length, 120)} / 120</span></span>
            <div className={`${fld} min-h-14 leading-normal`}>{body.replaceAll(/\s+/g, " ").trim().slice(0, 120) || "A prévia aparece aqui."}</div>
          </div>
          {phone ? null : <AttachmentsField postId={postId} ensureId={ensureSaved} onIdle={afterAttachments} />}
          <div className="border-line border-t pt-3.5">
            <span className={lbl}>Pronto para publicar</span>
            <div className="flex flex-col gap-2 text-[13px]">
              <div className="flex items-center gap-2"><span className={subject.trim() ? "text-signal" : "text-dim"}>{subject.trim() ? "✓" : "○"}</span>Assunto</div>
              <div className="flex items-center gap-2"><span className={labelList.length > 0 ? "text-signal" : "text-dim"}>{labelList.length > 0 ? "✓" : "○"}</span>Pelo menos uma label</div>
              <div className="flex items-center gap-2 text-[#fbbf24]"><span>!</span>Sem capa (opcional)</div>
            </div>
          </div>
          {post ? (
            <div className="border-line mt-auto border-t pt-3.5">
              {confirmingDelete ? (
                <div className="flex gap-2">
                  <Button type="button" variant="destructive" disabled={busy} data-agent-confirm="Exclui o post definitivamente" onClick={() => void onDelete()} className="h-9 flex-1 rounded-lg text-[13px]">Confirmar exclusão</Button>
                  <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)} className="border-line-3 h-9 rounded-lg border px-3 text-[13px]">Cancelar</Button>
                </div>
              ) : (
                <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(true)} className="text-dim h-auto px-0 text-[13px] hover:bg-transparent hover:underline">Excluir post</Button>
              )}
            </div>
          ) : null}
        </aside>
      </div>

      <BottomSheet open={confirmingPublish} onClose={() => setConfirmingPublish(false)} label="Publicar agora?">
        <h2 className="font-display m-0 mb-2 text-xl font-extrabold">Publicar agora?</h2>
        <p className="text-dim m-0 mb-5 leading-relaxed">O post fica visível para todos em /posts/{slug.trim() || "…"}.</p>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={busy}
            data-agent-confirm="Publica o post no site para qualquer visitante"
            onClick={() => { setConfirmingPublish(false); void onPublish(); }}
            className="bg-cta h-[52px] rounded-xl text-base font-semibold text-white active:scale-[0.97] disabled:opacity-50"
          >Publicar</button>
          <button type="button" onClick={() => setConfirmingPublish(false)} className="border-line-3 h-[52px] rounded-xl border text-base active:scale-[0.97]">Continuar editando</button>
        </div>
      </BottomSheet>

      <VersionsSheet
        open={versions}
        onClose={() => setVersions(false)}
        postId={postId}
        title={subject}
        published={published}
        onRestored={applyVersion}
      />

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
