import { createFileRoute } from "@tanstack/react-router";

import { PostEditor } from "@/components/posts/post-editor";

function NewPost() {
  const { assunto } = Route.useSearch();
  return <PostEditor initialSubject={assunto} />;
}

export const Route = createFileRoute("/_auth/escrever/")({
  head: () => ({ meta: [{ title: "Novo post" }] }),
  // The search panel's "Escrever post sobre ..." arrives with the subject filled in.
  validateSearch: (s: Record<string, unknown>): { assunto?: string } => ({
    assunto: typeof s.assunto === "string" ? s.assunto.slice(0, 200) : undefined,
  }),
  component: NewPost,
});
