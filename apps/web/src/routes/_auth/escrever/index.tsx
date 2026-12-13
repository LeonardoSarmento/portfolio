import { createFileRoute } from "@tanstack/react-router";

import { PostEditor } from "@/components/posts/post-editor";
import { createTranslate } from "@/i18n/translate";

function NewPost() {
  const { assunto } = Route.useSearch();
  return <PostEditor initialSubject={assunto} />;
}

export const Route = createFileRoute("/_auth/escrever/")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("editor.newTitle") }] }),
  // The search panel's "Escrever post sobre ..." arrives with the subject filled in.
  validateSearch: (s: Record<string, unknown>): { assunto?: string } => ({
    assunto: typeof s.assunto === "string" ? s.assunto.slice(0, 200) : undefined,
  }),
  component: NewPost,
});
