import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { Inbox } from "@/components/inbox";
import { MarkdownBody } from "@/components/markdown";
import { NotFound } from "@/components/not-found";
import { postsQueryOptions } from "@/lib/posts";

export const Route = createFileRoute("/posts/$slug")({
  validateSearch: (s: Record<string, unknown>): { label?: string } => ({
    label: typeof s.label === "string" ? s.label : undefined,
  }),
  loader: async ({ context, params }) => {
    const posts = await context.queryClient.ensureQueryData(postsQueryOptions);
    if (!posts.some((p) => p.slug === params.slug)) {throw notFound();}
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
  const { data: posts } = useSuspenseQuery(postsQueryOptions);
  const post = posts.find((p) => p.slug === slug)!;
  return (
    <Inbox label={label} slug={slug}>
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        {post.subject}
      </h1>
      <div className="mb-6 mt-4 flex items-center gap-3">
        <BotAvatar size={40} mood="happy" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{post.from}</p>
          <p className="text-muted-foreground text-xs tabular-nums">para: você · {post.date}</p>
        </div>
      </div>
      <MarkdownBody>{post.body}</MarkdownBody>
    </Inbox>
  );
}
