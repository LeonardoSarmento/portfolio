import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";

import { MarkdownBody } from "@/components/markdown";
import { NotFound } from "@/components/not-found";
import { ProjectSheet } from "@/components/project-sheet";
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

function ProjectPage() {
  const { slug } = Route.useParams();
  const { ficha } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const project = projects.find((p) => p.slug === slug)!;
  return (
    <article>
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        {project.title}
      </h1>
      <p className="text-muted-foreground mt-2 text-sm">{project.summary}</p>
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
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {project.stack.map((tech) => (
          <span key={tech} className="bg-muted rounded px-2 py-0.5 text-xs">
            {tech}
          </span>
        ))}
      </div>
      <div className="my-6 flex flex-wrap gap-3">
        <Link
          to="."
          search={{ ficha: true }}
          state={{ fichaFromApp: true }}
          className="rounded-md border px-3 py-1.5 text-sm font-medium"
        >
          Ficha rápida
        </Link>
        {project.repo ? (
          <a
            href={project.repo}
            target="_blank"
            rel="noreferrer"
            className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium"
          >
            Ver o código
          </a>
        ) : null}
        {project.demo ? (
          <a
            href={project.demo}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border px-3 py-1.5 text-sm font-medium"
          >
            Ver a demonstração
          </a>
        ) : null}
      </div>
      <MarkdownBody>{project.body}</MarkdownBody>
    </article>
  );
}
