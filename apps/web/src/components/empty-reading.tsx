import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { usePosts } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";

const bubble = "border-line-2 bg-card text-soft relative max-w-[360px] rounded-2xl rounded-bl-sm border px-4 py-3 text-[14px] leading-relaxed";
const cta = "bg-cta mt-4 inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]";

/** The shape both panes share: the companion, a line of its own, and one way in. */
function Companion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div data-testid="empty-reading" className="mx-auto flex min-h-[60vh] max-w-[460px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <BotAvatar size={88} mood="happy" label="Companheiro do portfólio" />
      <p className={bubble}>{title}</p>
      <div className="text-dim text-[13px] leading-normal">{children}</div>
    </div>
  );
}

/** Posts: nothing open yet. The companion says something about what is in the list and opens the newest. */
function Posts() {
  const { data: posts } = usePosts();
  const newest = posts[0];
  return (
    <Companion title={posts.length > 0 ? `Tem ${posts.length} ${posts.length === 1 ? "post" : "posts"} esperando por aqui. Escolhe um na lista ou começa pelo mais novo!` : "Ainda não tem post por aqui, mas logo chega novidade."}>
      {newest ? (
        <>
          <span>Mais recente: <b className="text-soft">{newest.subject}</b></span>
          <br />
          <Link to="/posts/$slug" params={{ slug: newest.slug }} className={cta}>Ler o mais recente</Link>
        </>
      ) : null}
    </Companion>
  );
}

/** Projects: the same idea, pointing at the first project. */
function Projects() {
  const projects = useQuery(projectsQueryOptions).data ?? [];
  const first = projects[0];
  return (
    <Companion title={projects.length > 0 ? `Cada um dos ${projects.length} projetos tem uma história por trás. Escolhe um na lista pra ver o resultado.` : "Os projetos ainda estão chegando."}>
      {first ? (
        <>
          <span>Para começar: <b className="text-soft">{first.title}</b></span>
          <br />
          <Link to="/projetos/$slug" params={{ slug: first.slug }} className={cta}>Ver este projeto</Link>
        </>
      ) : null}
    </Companion>
  );
}

/** What fills the reading area while no post or project is selected. */
export function EmptyReading({ kind }: { kind: "post" | "projeto" }) {
  return kind === "post" ? <Posts /> : <Projects />;
}
