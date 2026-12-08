import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { MarkdownBody } from "@/components/markdown";
import { NotFound } from "@/components/not-found";
import { PathIcon } from "@/components/path-icon";
import { ProjectSheet } from "@/components/project-sheet";
import { longDay } from "@/lib/dates";
import { AUTHOR_NAME } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/projetos/$slug")({
  validateSearch: (s: Record<string, unknown>): { ficha?: true } => ({
    ficha: s.ficha === true || s.ficha === "true" ? true : undefined,
  }),
  loader: async ({ context, params }) => {
    const projects = await context.queryClient.ensureQueryData(projectsQueryOptions);
    const project = projects.find((p) => p.slug === params.slug);
    if (!project) {throw notFound();}
    return { title: project.title };
  },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData?.title ?? "Projetos" }] }),
  notFoundComponent: () => (
    <NotFound title="Projeto não encontrado" hint="Esse projeto não existe ou foi removido." />
  ),
  component: ProjectPage,
});

const MOCK_ATTACHMENTS = [
  { name: "tela-inicial.png", label: "[captura 1]" },
  { name: "fluxo.png", label: "[captura 2]" },
  { name: "Ver código · GitHub", label: "[link]" },
] as const;

function ProjectPage() {
  const { slug } = Route.useParams();
  const { ficha } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const project = projects.find((p) => p.slug === slug)!;
  const related = projects.filter((p) => p.slug !== slug).slice(0, 2);
  const year = project.date.slice(0, 4);
  return (
    <>
      <div className="border-line text-dim flex items-center gap-1.5 border-b px-6 py-2.5 text-[13px]">
        <Link to="/projetos" className="hover:underline">Projetos</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground truncate">{project.title}</span>
        <span className="flex-1" />
        <Link to="." search={{ ficha: true }} state={{ fichaFromApp: true }} data-press className="border-line-2 text-foreground inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] active:scale-[0.97]">
          <PathIcon d="M15 4v16M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2z" size={15} strokeWidth={2} />
          Ficha do projeto
        </Link>
      </div>
      <ProjectSheet
        project={project}
        open={ficha === true}
        onOpenChange={(open) => {
          if (open) {
            void navigate({ to: ".", search: { ficha: true }, state: { fichaFromApp: true } });
          } else if (router.state.location.state.fichaFromApp) {
            // Opened inside the app: that entry is ours, so closing is going back (one Back leaves
            // the page, and Back never reopens the sheet).
            router.history.back();
          } else {
            // Landed on ?ficha from a link: there is nothing to go back to but another site.
            void navigate({ to: ".", search: {}, replace: true });
          }
        }}
      />
      <article className="max-w-[820px] px-5 py-8 md:px-12">
        <h1 className="font-display m-0 mb-5 text-[30px] leading-tight font-extrabold tracking-tight">{project.title}</h1>
        <div className="mb-6 flex items-center gap-3">
          <BotAvatar size={40} mood="happy" still />
          <div className="flex-1">
            <div className="font-semibold">{AUTHOR_NAME}</div>
            <div className="text-dim text-xs">para: você · {longDay(project.date)}</div>
          </div>
        </div>
        <div className="text-dim mb-[22px] flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
          <span>{year}</span><span aria-hidden="true">·</span>
          <span>Papel: {project.role ?? "[seu papel]"}</span><span aria-hidden="true">·</span>
          <span className="flex flex-wrap gap-1.5">
            {project.stack.map((t) => (
              <span key={t} className="border-line-2 text-soft rounded-full border px-2.5 py-px text-xs">{t}</span>
            ))}
          </span>
        </div>
        <div className="mb-7 flex flex-wrap gap-2.5">
          {project.demo ? (
            <a data-press href={project.demo} target="_blank" rel="noopener noreferrer" className="bg-cta inline-flex h-10 items-center gap-2 rounded-lg px-[18px] text-sm font-semibold text-white active:scale-[0.97]">Ver demonstração ↗</a>
          ) : null}
          {project.repo ? (
            <a data-press href={project.repo} target="_blank" rel="noopener noreferrer" className="border-line-3 text-foreground inline-flex h-10 items-center gap-2 rounded-lg border px-[18px] text-sm active:scale-[0.97]">Ver o código ↗</a>
          ) : null}
        </div>

        <MarkdownBody variant="inbox">{project.body}</MarkdownBody>

        <section aria-label="Anexos" className="border-line mt-7 border-t pt-[18px]">
          <div className="text-dim mb-2.5 text-xs uppercase">3 anexos</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {MOCK_ATTACHMENTS.map((a) => (
              <div key={a.name} className="border-line bg-field overflow-hidden rounded-[10px] border">
                <div className="bg-[#171717] flex h-24 items-center justify-center text-xs text-[#737373]">{a.label}</div>
                <div className="px-2.5 py-2 text-xs">{a.name}</div>
              </div>
            ))}
          </div>
        </section>

        {related.length > 0 ? (
          <section aria-label="Projetos relacionados" className="border-line mt-8 border-t pt-[18px]">
            <div className="text-dim mb-2.5 text-xs uppercase">Projetos relacionados</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {related.map((p) => (
                <Link key={p.slug} to="/projetos/$slug" params={{ slug: p.slug }} search={{}} className="border-line text-foreground block rounded-[10px] border px-3.5 py-3">
                  <div className="text-sm font-semibold">{p.title}</div>
                  <div className="text-dim mt-0.5 line-clamp-1 text-xs">{p.summary}</div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </>
  );
}
