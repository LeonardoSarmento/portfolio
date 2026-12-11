import { Link, createFileRoute } from "@tanstack/react-router";

import { AmbientBackground } from "@/components/ambient";
import { MenuButton } from "@/components/mobile-nav";
import { PathIcon } from "@/components/path-icon";
import { ADMIN_LIST_LIMIT, useAdminPosts } from "@/lib/posts-admin";
import { useUnreadCount } from "@/lib/messages-admin";

export const Route = createFileRoute("/_auth/dashboard")({
  head: () => ({ meta: [{ title: "Painel" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(context.trpc.post.adminList.queryOptions({ limit: ADMIN_LIST_LIMIT })),
      context.queryClient.ensureQueryData(context.trpc.message.unreadCount.queryOptions()),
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
  const drafts = data.items.filter((post) => post.status !== "published").length;
  const published = data.items.length - drafts;
  const name = session.data?.user.name?.split(" ")[0] ?? "";

  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <div className="border-line text-dim flex items-center gap-1.5 border-b px-4 py-2.5 text-[13px] md:px-6">
        <span className="md:hidden"><MenuButton /></span>
        <span className="text-foreground">Painel</span>
      </div>
      <div className="flex max-w-[860px] flex-col gap-8 px-5 py-8 md:px-12">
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
        </div>
      </div>
    </div>
  );
}
