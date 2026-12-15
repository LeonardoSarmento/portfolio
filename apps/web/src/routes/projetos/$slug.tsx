import { useSuspenseQuery } from "@tanstack/react-query";
import { useDates, useT } from "@/i18n/react";
import { createTranslate } from "@/i18n/translate";
import { breadcrumbJsonLd, pageMeta, projectJsonLd } from "@/lib/seo";
import { outlineOf } from "@portfolio/ui/lib/markdown-outline";
import { Link, createFileRoute, notFound, useNavigate, useParams, useRouter, useSearch } from "@tanstack/react-router";

import { PageHeader } from "@/components/layout/page-header";
import { AuthorAvatar } from "@/components/ui/author-avatar";
import { MarkdownBody } from "@/components/ui/markdown";
import { ProjectCover } from "@/components/projects/project-card";
import { NotFound } from "@/components/ui/not-found";
import { PathIcon } from "@/components/ui/path-icon";
import { ProjectSheet } from "@/components/projects/project-sheet";
import { useActiveHeading, outlineLink } from "@/lib/active-heading";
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
    const { slug, title, summary, date, stack, repo, demo, cover } = project;
    return { slug, title, summary, date, stack, repo, demo, cover };
  },
  head: ({ loaderData, match }) => {
    const { locale } = match.context.i18n;
    const t = createTranslate(locale);
    const title = loaderData ? `${loaderData.title} · ${t("brand.name")}` : t("pages.projects");
    const description = loaderData?.summary || t("pages.projectsDescription");
    return {
      meta: [{ title }, ...pageMeta({ title, description, path: match.pathname, locale, siteName: t("brand.name") })],
      scripts: loaderData
        ? [
            projectJsonLd({ ...loaderData, summary: description, locale }),
            breadcrumbJsonLd([{ name: t("brand.name"), path: "/" }, { name: t("pages.projects"), path: "/projetos" }, { name: loaderData.title, path: match.pathname }], locale),
          ]
        : [],
    };
  },
  notFoundComponent: ProjectMissing,
  component: ProjectPage,
});

function ProjectMissing() {
  const t = useT();
  return <NotFound title={t("pages.projectNotFound")} hint={t("pages.projectNotFoundHint")} />;
}

function ProjectPage() {
  // While the router is leaving this page for one that is still loading, this page's match is already gone: the strict
  // `Route.use*` hooks would throw (React recovers, but the console fills with errors). Render nothing for that moment.
  const params = useParams({ from: "/projetos/$slug", shouldThrow: false });
  const search = useSearch({ from: "/projetos/$slug", shouldThrow: false });
  return params && search ? <ProjectPageContent slug={params.slug} ficha={search.ficha} /> : null;
}

function ProjectPageContent({ slug, ficha }: { slug: string; ficha?: true }) {
  const t = useT();
  const { longDay } = useDates();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const project = projects.find((p) => p.slug === slug)!;
  const related = projects.filter((p) => p.slug !== slug).slice(0, 2);
  const outline = outlineOf(project.body).filter((i) => i.depth === 2);
  const active = useActiveHeading(outline.map((i) => i.id));
  const year = project.date.slice(0, 4);
  return (
    <>
      <PageHeader
        trail={[{ label: t("nav.projects"), to: "/projetos" }, { label: project.title }]}
        meta={<span>{year}{project.stack.length > 0 ? ` · ${project.stack.slice(0, 3).join(", ")}` : ""}</span>}
      >
        <Link to="." search={{ ficha: true }} state={{ fichaFromApp: true }} data-press className="border-line-2 text-foreground inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] active:scale-[0.97]">
          <PathIcon d="M15 4v16M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2z" size={15} strokeWidth={2} />
          {t("pages.projectSheet")}
        </Link>
      </PageHeader>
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
      <div className="flex items-start gap-10 px-5 py-8 md:px-12">
      <article className="max-w-[960px] min-w-0 flex-1 max-[1599px]:mx-auto min-[1600px]:max-w-[820px]">
        <h1 className="font-display m-0 mb-5 text-[30px] leading-tight font-extrabold tracking-tight">{project.title}</h1>
        <div className="mb-6 flex items-center gap-3">
          <AuthorAvatar size={40} />
          <div className="flex-1">
            <div className="font-semibold">{AUTHOR_NAME}</div>
            <div className="text-dim text-xs">{t("pages.toYou")} · {longDay(project.date)}</div>
          </div>
        </div>
        <div className="text-dim mb-[22px] flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
          <span>{year}</span><span aria-hidden="true">·</span>
          {project.role ? <><span>{t("pages.roleLabel", project.role)}</span><span aria-hidden="true">·</span></> : null}
          <span className="flex flex-wrap gap-1.5">
            {project.stack.map((t) => (
              <span key={t} className="border-line-2 text-soft rounded-full border px-2.5 py-px text-xs">{t}</span>
            ))}
          </span>
        </div>
        <div className="mb-7 flex flex-wrap gap-2.5">
          {project.demo ? (
            <a data-press href={project.demo} target="_blank" rel="noopener noreferrer" className="bg-cta inline-flex h-10 items-center gap-2 rounded-lg px-[18px] text-sm font-semibold text-white active:scale-[0.97]">{t("pages.seeDemo")}</a>
          ) : null}
          {project.repo ? (
            <a data-press href={project.repo} target="_blank" rel="noopener noreferrer" className="border-line-3 text-foreground inline-flex h-10 items-center gap-2 rounded-lg border px-[18px] text-sm active:scale-[0.97]">{t("pages.seeCode")}</a>
          ) : null}
        </div>

        <MarkdownBody variant="inbox">{project.body}</MarkdownBody>

        {related.length > 0 ? (
          <section aria-label={t("pages.related")} className="border-line mt-8 border-t pt-[18px] min-[1600px]:hidden">
            <div className="text-dim mb-2.5 text-xs uppercase">{t("pages.related")}</div>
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
      <aside aria-label={t("pages.sideSheet")} className="sticky top-6 hidden w-[260px] flex-none flex-col gap-6 text-[13px] min-[1600px]:flex">
        <ProjectCover project={project} className="aspect-[16/9] w-full rounded-[12px]" />
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="text-faint">{t("projects.year")}</dt><dd className="m-0">{year}</dd>
          {project.role ? <><dt className="text-faint">{t("projects.role")}</dt><dd className="m-0">{project.role}</dd></> : null}
          {project.client ? <><dt className="text-faint">{t("projects.client")}</dt><dd className="m-0">{project.client}</dd></> : null}
          {project.status ? <><dt className="text-faint">{t("projects.status")}</dt><dd className="m-0">{project.status}</dd></> : null}
          {project.stack.length > 0 ? <><dt className="text-faint">{t("projects.stack")}</dt><dd className="m-0">{project.stack.join(", ")}</dd></> : null}
        </dl>
        {outline.length > 0 ? (
          <nav aria-label={t("pages.inThisProject")}>
            <div className="text-faint mb-2.5 text-[11px] tracking-[0.06em] uppercase">{t("pages.inThisProject")}</div>
            <div className="border-line flex flex-col gap-0.5 border-l">
              {outline.map((item) => (
                <a key={item.id} href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined} className={outlineLink(active === item.id)}>{item.text}</a>
              ))}
            </div>
          </nav>
        ) : null}
        {related.length > 0 ? (
          <nav aria-label={t("pages.otherProjects")}>
            <div className="text-faint mb-2.5 text-[11px] tracking-[0.06em] uppercase">{t("pages.otherProjects")}</div>
            <div className="flex flex-col gap-2">
              {related.map((p) => (
                <Link key={p.slug} to="/projetos/$slug" params={{ slug: p.slug }} search={{}} className="border-line hover:[@media(hover:hover)]:border-line-3 block rounded-[10px] border px-3 py-2.5">
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-dim mt-0.5 line-clamp-1 text-xs">{p.summary}</div>
                </Link>
              ))}
            </div>
          </nav>
        ) : null}
      </aside>
      </div>
    </>
  );
}
