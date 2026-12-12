import { Link, createFileRoute } from "@tanstack/react-router";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { PathIcon } from "@/components/ui/path-icon";
import { ADMIN_LIST_LIMIT, useAdminPosts } from "@/lib/posts-admin";
import { whenShort } from "@/lib/dates";
import { INBOX_LIMIT, useInbox, useUnreadCount } from "@/lib/messages-admin";

export const Route = createFileRoute("/_auth/dashboard")({
  head: () => ({ meta: [{ title: "Painel" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT })),
      context.queryClient.ensureQueryData(context.trpc.message.unreadCount.queryOptions()),
      context.queryClient.ensureQueryData(context.trpc.message.list.queryOptions({ limit: INBOX_LIMIT })),
    ]),
  component: Dashboard,
});

const card = "border-line bg-card flex flex-col gap-1 rounded-[14px] border p-5 active:scale-[0.99] hover:[@media(hover:hover)]:bg-row-hover";

// The author's start page: what is waiting (drafts, unread messages) and the way to write. Only the
// signed-in author gets here (the route is behind the login); the numbers come from the same queries
// as the Rascunhos and Mensagens screens.
function Dashboard() {
  const { session } = Route.useRouteContext();
  const { data } = useAdminPosts();
  const { data: unread } = useUnreadCount();
  const { data: inbox } = useInbox();
  const drafts = data.items.filter((post) => post.status !== "published").length;
  const published = data.items.length - drafts;
  const recentMessages = inbox.items.slice(0, 4);
  const recentPosts = [...data.items].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 4);
  const name = session.data?.user.name?.split(" ")[0] ?? "";

  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader
        trail={[{ label: "Painel" }]}
        meta={<span>{unread} {unread === 1 ? "mensagem não lida" : "mensagens não lidas"} · {drafts} {drafts === 1 ? "rascunho" : "rascunhos"}</span>}
      />
      <div className="flex max-w-[1000px] flex-col gap-8 px-5 py-8 md:px-12">
        <div>
          <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">{name ? `Olá, ${name}.` : "Olá."}</h1>
          <p className="text-dim m-0">Só você vê esta página. Daqui você escreve, retoma um rascunho e lê as mensagens do contato.</p>
        </div>
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-3">
          <li>
            <Link to="/rascunhos" className={card}>
              <span className="text-faint text-[11px] tracking-[0.06em] uppercase">Rascunhos</span>
              <b className="font-display text-[32px] font-extrabold" data-testid="count-drafts">{drafts}</b>
              <span className="text-dim text-xs">para terminar</span>
            </Link>
          </li>
          <li>
            <Link to="/rascunhos" className={card}>
              <span className="text-faint text-[11px] tracking-[0.06em] uppercase">Publicados</span>
              <b className="font-display text-[32px] font-extrabold" data-testid="count-published">{published}</b>
              <span className="text-dim text-xs">no ar</span>
            </Link>
          </li>
          <li>
            <Link to="/mensagens" className={card}>
              <span className="text-faint text-[11px] tracking-[0.06em] uppercase">Mensagens</span>
              <b className="font-display text-[32px] font-extrabold" data-testid="count-unread">{unread}</b>
              <span className="text-dim text-xs">{unread === 1 ? "não lida" : "não lidas"}</span>
            </Link>
          </li>
        </ul>
        <div className="flex flex-wrap gap-3">
          <Link to="/escrever" data-press className="bg-cta inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">
            <PathIcon d="M4 20l1-5L16 4l4 4L9 19z" size={16} strokeWidth={1.9} />Escrever post
          </Link>
          <Link to="/mensagens" className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px]">Ver mensagens</Link>
          <Link to="/configuracoes" className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-[13px]">Configurações</Link>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <section aria-label="Mensagens recentes" className="border-line bg-card overflow-hidden rounded-[14px] border">
            <div className="flex items-baseline px-5 pt-4 pb-2"><h2 className="text-faint m-0 flex-1 text-[11px] font-semibold tracking-[0.08em] uppercase">Mensagens recentes</h2><Link to="/mensagens" className="text-signal-soft text-xs hover:underline">Ver todas</Link></div>
            {recentMessages.length === 0 ? <p className="text-dim m-0 px-5 pb-5 text-[13px]">Nenhuma mensagem ainda. Elas chegam pelo formulário de contato.</p> : (
              <ul className="m-0 list-none p-0">
                {recentMessages.map((message) => (
                  <li key={message.id} className="border-line border-t">
                    <Link to="/mensagens/$id" params={{ id: message.id }} className="hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-0.5 px-5 py-3">
                      <span className="flex items-center gap-2"><b className={`min-w-0 flex-1 truncate ${message.readAt ? "font-normal" : "font-semibold"}`}>{message.name}</b><span className="text-dim text-xs">{whenShort(message.createdAt)}</span></span>
                      <span className="text-dim truncate text-[13px]">{message.subject}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-label="Editados por último" className="border-line bg-card overflow-hidden rounded-[14px] border">
            <div className="flex items-baseline px-5 pt-4 pb-2"><h2 className="text-faint m-0 flex-1 text-[11px] font-semibold tracking-[0.08em] uppercase">Editados por último</h2><Link to="/rascunhos" className="text-signal-soft text-xs hover:underline">Ver todos</Link></div>
            {recentPosts.length === 0 ? <p className="text-dim m-0 px-5 pb-5 text-[13px]">Nenhum post ainda. Comece por &ldquo;Escrever post&rdquo;.</p> : (
              <ul className="m-0 list-none p-0">
                {recentPosts.map((post) => (
                  <li key={post.id} className="border-line border-t">
                    <Link to="/escrever/$id" params={{ id: post.id }} className="hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-0.5 px-5 py-3">
                      <span className="flex items-center gap-2"><b className="min-w-0 flex-1 truncate font-semibold">{post.subject}</b><span className="text-dim border-line-2 rounded-full border px-2 py-px text-[11px]">{post.status === "published" ? "publicado" : "rascunho"}</span></span>
                      <span className="text-dim text-xs">{whenShort(post.updatedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
