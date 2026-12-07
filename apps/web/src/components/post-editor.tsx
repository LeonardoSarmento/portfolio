import { postInput, slugify } from "@portfolio/api/schemas/post";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";
import { Textarea } from "@portfolio/ui/components/textarea";
import { toast } from "@portfolio/ui/components/toast";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { MarkdownBody } from "@/components/markdown";
import { saveErrorMessage, usePostMutations } from "@/lib/posts-admin";

type Existing = {
  id: string;
  slug: string;
  subject: string;
  body: string;
  labels: Array<string>;
  status: "draft" | "published";
};

type FieldErrors = Partial<Record<"slug" | "subject" | "body" | "labels", string>>;

/** Labels are typed as "a, b, c"; the server schema normalizes case and duplicates. */
const splitLabels = (text: string) =>
  text
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean);

/**
 * Markdown editor with a live preview. It writes Markdown, the same format the site stores and
 * renders (ADR 0006); a rich-text editor can replace the textarea later without changing data.
 */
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
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  // Set after the first save of a new post: later saves update it instead of creating a second one.
  const [createdId, setCreatedId] = useState<string | null>(null);

  const published = post?.status === "published";
  const savedId = post?.id ?? createdId;
  const slugChanged = published && slug !== post?.slug;

  const fieldIds = ["subject", "slug", "labels", "body"] as const;
  type Field = (typeof fieldIds)[number];
  /** Typing in a field clears that field's error; the rest stay until the next save. */
  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  /** Validates with the server's own schema; returns the parsed input or shows the errors. */
  function parse() {
    const parsed = postInput.safeParse({ slug, subject, body, labels: splitLabels(labels) });
    if (parsed.success) {
      setErrors({});
      return parsed.data;
    }
    const next: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "slug" || field === "subject" || field === "body" || field === "labels") {
        next[field] ??= issue.message;
      }
    }
    setErrors(next);
    const firstInvalid = fieldIds.find((id) => next[id]);
    if (firstInvalid) {document.getElementById(firstInvalid)?.focus();}
    return null;
  }

  /** Saves, creating the post on first save. Returns the id, or null when it failed. */
  async function save() {
    const input = parse();
    if (!input) {return null;}
    try {
      if (savedId) {
        await update.mutateAsync({ ...input, id: savedId });
        return savedId;
      }
      const created = await create.mutateAsync(input);
      setCreatedId(created.id);
      return created.id;
    } catch (error) {
      const message = saveErrorMessage(error);
      if (message.includes("endereço")) {
        setErrors({ slug: message });
        document.getElementById("slug")?.focus();
      }
      toast.error(message);
      return null;
    }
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
      if (!post) {await navigate({ to: "/escrever/$id", params: { id }, replace: true });}
    });

  const onPublish = () =>
    run(async () => {
      const id = await save();
      if (!id) {return;}
      try {
        await publish.mutateAsync({ id });
        toast.success("Post publicado");
        await navigate({ to: "/posts/$slug", params: { slug }, search: {} });
      } catch (error) {
        toast.error(saveErrorMessage(error));
      }
    });

  const onUnpublish = () =>
    run(async () => {
      if (!savedId) {return;}
      try {
        await unpublish.mutateAsync({ id: savedId });
        toast.success("Post voltou a ser rascunho");
      } catch (error) {
        toast.error(saveErrorMessage(error));
      }
    });

  const onDelete = () =>
    run(async () => {
      if (!post) {return;}
      try {
        await remove.mutateAsync({ id: post.id });
        toast.success("Post excluído");
        await navigate({ to: "/rascunhos" });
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
        <span
          className="rounded bg-muted px-2 py-0.5 text-xs"
          data-testid="status"
        >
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

      <div className="flex gap-2 md:hidden" role="group" aria-label="Modo de edição">
        {(["write", "preview"] as const).map((name) => (
          <Button
            key={name}
            type="button"
            variant={tab === name ? "default" : "outline"}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {name === "write" ? "Escrever" : "Prévia"}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className={`space-y-2 ${tab === "preview" ? "hidden md:block" : ""}`}>
          <Label htmlFor="body">Texto (Markdown)</Label>
          <Textarea
            id="body"
            name="body"
            rows={22}
            className="font-mono"
            value={body}
            aria-invalid={Boolean(errors.body)}
            aria-describedby={errors.body ? "body-error" : undefined}
            onChange={(event) => {
              setBody(event.target.value);
              clearError("body");
            }}
          />
          {errors.body ? (
            <p id="body-error" role="alert" className="text-sm text-red-500">
              {errors.body}
            </p>
          ) : null}
        </div>
        <section
          aria-label="Prévia"
          className={`min-w-0 space-y-2 ${tab === "write" ? "hidden md:block" : ""}`}
        >
          <p className="text-sm font-medium">Prévia</p>
          <div className="min-h-40 rounded-md border p-4" data-testid="preview">
            {body.trim() ? (
              <MarkdownBody>{body}</MarkdownBody>
            ) : (
              <p className="text-sm text-muted-foreground">A prévia aparece aqui enquanto você escreve.</p>
            )}
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={busy}>
          {published ? "Salvar alterações" : "Salvar rascunho"}
        </Button>
        {published ? (
          <Button type="button" variant="outline" disabled={busy} onClick={() => void onUnpublish()}>
            Despublicar
          </Button>
        ) : (
          <Button type="button" variant="outline" disabled={busy} onClick={() => void onPublish()}>
            Publicar
          </Button>
        )}
        {post ? (
          confirmingDelete ? (
            <>
              <Button type="button" variant="destructive" disabled={busy} onClick={() => void onDelete()}>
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
      </div>
    </form>
  );
}
