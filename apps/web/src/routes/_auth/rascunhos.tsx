import { Button } from "@portfolio/ui/components/button";
import { Link, createFileRoute } from "@tanstack/react-router";

import { dayOf } from "@/lib/posts";
import { ADMIN_LIST_LIMIT, useAdminPosts } from "@/lib/posts-admin";

export const Route = createFileRoute("/_auth/rascunhos")({
  head: () => ({ meta: [{ title: "Meus posts" }] }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(
      context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT }),
    ),
  component: Drafts,
});

function Drafts() {
  const { data } = useAdminPosts();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Meus posts</h1>
        <Button render={<Link to="/escrever" />}>Novo post</Button>
      </header>
      {data.items.length === 0 ? (
        <p className="text-muted-foreground">Nenhum post ainda. Comece por um novo.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {data.items.map((post) => (
            <li key={post.id}>
              <Link
                to="/escrever/$id"
                params={{ id: post.id }}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{post.subject}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    /posts/{post.slug} · editado em {dayOf(post.updatedAt)}
                  </span>
                </span>
                <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs">
                  {post.status === "published" ? "Publicado" : "Rascunho"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
