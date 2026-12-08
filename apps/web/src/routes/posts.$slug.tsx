import { postSlug } from "@portfolio/api/schemas/post";
import { readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { Inbox } from "@/components/inbox";
import { MarkdownBody } from "@/components/markdown";
import { NotFound } from "@/components/not-found";
import { PostOutline } from "@/components/post-outline";
import { AUTHOR_NAME, dayOf, isNotFound, listPostsOptions, postOptions, usePost } from "@/lib/posts";

export const Route = createFileRoute("/posts/$slug")({
  validateSearch: (s: Record<string, unknown>): { label?: string } => ({
    label: typeof s.label === "string" ? s.label : undefined,
  }),
  loader: async ({ context, params }) => {
    const { queryClient, trpc } = context;
    // A slug the server would refuse (uppercase, underscore, too long) is "no such post", not a failure.
    if (!postSlug.safeParse({ slug: params.slug }).success) {throw notFound();}
    // Both are part of the page (the list is the column beside the post). Settling both first lets
    // the post decide 404 even when the list is slow; any other failure goes to the error state.
    const [, post] = await Promise.allSettled([
      queryClient.ensureQueryData(listPostsOptions(trpc)),
      queryClient.ensureQueryData(postOptions(trpc, params.slug)),
    ]);
    if (post.status === "rejected") {
      if (isNotFound(post.reason)) {throw notFound();}
      throw post.reason;
    }
  },
  notFoundComponent: PostNotFound,
  component: PostPage,
});

function PostNotFound() {
  const { slug } = Route.useParams();
  const { label } = Route.useSearch();
  return (
    <Inbox label={label} slug={slug}>
      <NotFound title="Post não encontrado" hint="Esse post não existe ou foi removido." />
    </Inbox>
  );
}

function PostPage() {
  const { slug } = Route.useParams();
  const { label } = Route.useSearch();
  const { data: post } = usePost(slug);
  return (
    <Inbox label={label} slug={slug}>
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        {post.subject}
      </h1>
      <div className="mb-6 mt-4 flex items-center gap-3">
        <BotAvatar size={40} mood="happy" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{AUTHOR_NAME}</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            para: você · {dayOf(post.publishedAt)} ·{" "}
            <span data-testid="reading-time">{readingMinutes(post.body)} min de leitura</span>
          </p>
        </div>
      </div>
      <PostOutline body={post.body} />
      <MarkdownBody>{post.body}</MarkdownBody>
    </Inbox>
  );
}
