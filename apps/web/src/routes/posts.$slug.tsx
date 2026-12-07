import { postSlug } from "@portfolio/api/schemas/post";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { Inbox } from "@/components/inbox";
import { MarkdownBody } from "@/components/markdown";
import { NotFound } from "@/components/not-found";
import { AUTHOR_NAME, isNotFound, listPostsOptions, postOptions, usePost } from "@/lib/posts";

export const Route = createFileRoute("/posts/$slug")({
  validateSearch: (s: Record<string, unknown>): { label?: string } => ({
    label: typeof s.label === "string" ? s.label : undefined,
  }),
  loader: async ({ context, params }) => {
    const { queryClient, trpc } = context;
    // A slug the server would refuse (uppercase, underscore, too long) is "no such post", not a failure.
    if (!postSlug.safeParse({ slug: params.slug }).success) {throw notFound();}
    // The list warms the cache for the column beside the post; the post itself decides 404.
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
            para: você · {post.publishedAt?.slice(0, 10)}
          </p>
        </div>
      </div>
      <MarkdownBody>{post.body}</MarkdownBody>
    </Inbox>
  );
}
