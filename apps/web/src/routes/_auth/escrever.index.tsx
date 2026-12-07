import { createFileRoute } from "@tanstack/react-router";

import { PostEditor } from "@/components/post-editor";

export const Route = createFileRoute("/_auth/escrever/")({
  head: () => ({ meta: [{ title: "Novo post" }] }),
  component: () => <PostEditor />,
});
