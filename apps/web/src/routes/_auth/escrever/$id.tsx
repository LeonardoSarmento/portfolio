import { createFileRoute, notFound } from "@tanstack/react-router";

import { NotFound } from "@/components/ui/not-found";
import { useT } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import { PostEditor } from "@/components/posts/post-editor";
import { isNotFound } from "@/lib/posts";
import { useAdminPost } from "@/lib/posts-admin";

export const Route = createFileRoute("/_auth/escrever/$id")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("editor.editTitle") }] }),
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(
        context.trpc.post.adminById.queryOptions({ id: params.id }),
      );
    } catch (error) {
      // A malformed id is refused by validation (BAD_REQUEST); to the author both mean "no such post".
      if (isNotFound(error) || (error as { data?: { code?: string } }).data?.code === "BAD_REQUEST") {
        throw notFound();
      }
      throw error;
    }
  },
  notFoundComponent: () => (
    <div className="p-6">
      <PostMissing />
    </div>
  ),
  component: EditPost,
});

function PostMissing() {
  const t = useT();
  return <NotFound title={t("editor.notFound")} hint={t("editor.notFoundHint")} />;
}

function EditPost() {
  const { id } = Route.useParams();
  const { data: post } = useAdminPost(id);
  // `key` remounts the form when a different post is opened, so its fields start from that post.
  return <PostEditor key={post.id} post={post} />;
}
