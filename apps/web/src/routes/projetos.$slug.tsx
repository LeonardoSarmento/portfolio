import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { MarkdownBody } from "@/components/markdown";
import { projectsQueryOptions } from "@/lib/projects";

export const Route = createFileRoute("/projetos/$slug")({
  loader: async ({ context, params }) => {
    const projects = await context.queryClient.ensureQueryData(projectsQueryOptions);
    const project = projects.find((p) => p.slug === params.slug);
    if (!project) {throw notFound();}
    return { title: project.title };
  },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData?.title ?? "Projetos" }] }),
  notFoundComponent: () => (
    <div>
      <h1 className="font-heading text-xl font-semibold">Projeto não encontrado</h1>
      <p className="text-muted-foreground mt-2 text-sm">Esse projeto não existe ou foi removido.</p>
    </div>
  ),
  component: ProjectPage,
});

function ProjectPage() {
  const { slug } = Route.useParams();
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const project = projects.find((p) => p.slug === slug)!;
  return (
    <article>
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        {project.title}
      </h1>
      <p className="text-muted-foreground mt-2 text-sm">{project.summary}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {project.stack.map((tech) => (
          <span key={tech} className="bg-muted rounded px-2 py-0.5 text-xs">
            {tech}
          </span>
        ))}
      </div>
      <div className="my-6 flex flex-wrap gap-3">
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
