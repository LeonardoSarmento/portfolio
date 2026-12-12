import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { MenuButton } from "@/components/layout/mobile-nav";
import { PathIcon } from "@/components/ui/path-icon";
import { ListSkeleton } from "@/components/ui/states";
import { dayOf } from "@/lib/posts";
import { ADMIN_LIST_LIMIT, usePostMutations, useAdminPosts } from "@/lib/posts-admin";

export const Route = createFileRoute("/_auth/rascunhos")({
  head: () => ({ meta: [{ title: "Rascunhos" }] }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(
      context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT }),
    ),
  pendingComponent: () => (
    <div className="font-ui text-sm" aria-label="Carregando os rascunhos">
      <header className="border-line border-b px-5 py-3.5"><h1 className="font-display m-0 text-[22px] font-extrabold">Rascunhos</h1></header>
      <ListSkeleton />
    </div>
  ),
  component: Drafts,
});

/** "agora", "há 2 min", "há 3 h", "ontem", "há 5 dias", then the date. */
function savedAgo(updatedAt: unknown) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(updatedAt as string).getTime()) / 60_000));
  if (minutes < 1) {return "agora";}
  if (minutes < 60) {return `há ${minutes} min`;}
  const hours = Math.round(minutes / 60);
  if (hours < 24) {return `há ${hours} h`;}
  const days = Math.round(hours / 24);
  if (days === 1) {return "ontem";}
  return days < 30 ? `há ${days} dias` : `em ${dayOf(updatedAt as string)}`;
}

// Design 38: the author's drafts as a plain list (title, state, when it was saved), with "Escrever
// post" on top. The published posts come after, so they can still be opened to edit. The server gives
// no word count, so the row does not show one.
function Drafts() {
  const { data } = useAdminPosts();
  const { remove } = usePostMutations();
  const [menu, setMenu] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const drafts = data.items.filter((post) => post.status !== "published");
  const published = data.items.filter((post) => post.status === "published");

  const row = (post: (typeof data.items)[number]) => (
    <li key={post.id} className="border-line relative border-b">
      <div className="flex items-center">
        <Link to="/escrever/$id" params={{ id: post.id }} className="min-w-0 flex-1 px-5 py-3.5 hover:[@media(hover:hover)]:bg-row-hover">
          <b className="font-display block truncate text-base font-extrabold">{post.subject}</b>
          <span className="text-dim mt-1 flex items-center gap-2 text-xs">
            <span aria-hidden="true" className={`size-1.5 rounded-full ${post.status === "published" ? "bg-signal" : "bg-[#fbbf24]"}`} />
            {post.status === "published" ? "Publicado" : "Rascunho"}
            <span aria-hidden="true">·</span>
            {post.status === "published" ? `/posts/${post.slug} · editado ${savedAgo(post.updatedAt)}` : `salvo ${savedAgo(post.updatedAt)}`}
          </span>
        </Link>
        <button
          type="button"
          aria-label={`Mais ações para ${post.subject}`}
          aria-expanded={menu === post.id}
          onClick={() => { setMenu(menu === post.id ? null : post.id); setConfirming(null); setFailed(false); }}
          className="text-dim mr-3 flex size-9 flex-none items-center justify-center rounded-lg hover:[@media(hover:hover)]:bg-row-hover"
        >
          <PathIcon d="M5 12h.01M12 12h.01M19 12h.01" size={20} strokeWidth={3} />
        </button>
      </div>
      {menu === post.id ? (
        <div role="group" aria-label="Ações" className="border-line bg-card flex flex-wrap items-center gap-2 border-t px-5 py-2.5 text-[13px]">
          <Link to="/escrever/$id" params={{ id: post.id }} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5">Abrir no editor</Link>
          {post.status === "published" ? <Link to="/posts/$slug" params={{ slug: post.slug }} search={{}} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5">Ver no site</Link> : null}
          {confirming === post.id ? (
            <>
              <button
                type="button"
                data-agent-confirm="Exclui o post definitivamente"
                onClick={() => remove.mutate({ id: post.id }, { onSuccess: () => { setMenu(null); setConfirming(null); }, onError: () => setFailed(true) })}
                className="inline-flex h-9 items-center rounded-lg bg-destructive px-3.5 font-semibold text-white"
              >Confirmar exclusão</button>
              <button type="button" onClick={() => setConfirming(null)} className="text-dim h-9 px-2">Cancelar</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(post.id)} className="h-9 px-2 text-[#f87171] hover:underline">Excluir</button>
          )}
          {failed ? <span role="alert" className="text-destructive text-xs">Não foi possível excluir agora.</span> : null}
        </div>
      ) : null}
    </li>
  );

  return (
    <div className="font-ui @container relative isolate min-h-full text-sm">
      <AmbientBackground />
      <header data-ambient-inset className="border-line flex items-center gap-3 border-b px-5 py-3">
        <span className="md:hidden"><MenuButton /></span>
        <h1 className="font-display m-0 flex-1 text-[22px] font-extrabold">Rascunhos <span className="text-dim text-sm font-normal">{drafts.length}</span></h1>
        <Link to="/escrever" data-press className="bg-cta inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
          <PathIcon d="M12 5v14M5 12h14" size={16} strokeWidth={2.2} />Escrever post
        </Link>
      </header>
      <div className="@5xl:grid @5xl:grid-cols-2 @5xl:items-start">
        <div>
        {drafts.length === 0 ? (
          <div className="px-7 py-14 text-center" data-testid="drafts-empty">
            <div className="mb-3.5 flex justify-center"><BotAvatar size={88} state="waiting" /></div>
            <h2 className="font-display m-0 mb-1.5 text-lg font-extrabold">Nenhum rascunho</h2>
            <p className="text-dim m-0 leading-relaxed">Escreva um post novo: ele fica aqui, salvo sozinho, até você publicar.</p>
          </div>
        ) : (
          <ul className="m-0 list-none p-0">{drafts.map(row)}</ul>
        )}
        <p className="text-dim px-5 py-4 text-[13px]">Rascunhos não aparecem para visitantes. Abrir um leva ao editor, no ponto em que você parou.</p>
        </div>
        {published.length > 0 ? (
          <section aria-label="Publicados" className="@5xl:border-line @5xl:border-l">
            <h2 className="font-display m-0 px-5 pt-3 pb-1 text-base font-extrabold">Publicados <span className="text-dim text-sm font-normal">{published.length}</span></h2>
            <ul className="m-0 list-none p-0">{published.map(row)}</ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
