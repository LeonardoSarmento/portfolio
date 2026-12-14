import { CoverImage } from "@/components/ui/cover-image";
import { Link } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import type { Project } from "@/lib/projects";

/** A cover drawn from the slug (projects carry no image): same green family as a post cover, a different angle per project. */
function hue(slug: string) {
  let h = 0;
  for (const ch of slug) {
    h = (h * 31 + ch.charCodeAt(0)) % 360;
  }
  return h;
}

/** The generated cover of a project: gradient, grid and the first letters of the title. */
export function ProjectCover({ project, className = "" }: { project: Project; className?: string }) {
  if (project.cover) {
    return <CoverImage src={project.cover} alt="" loading="lazy" className={`border-line object-cover ${className}`} />;
  }
  const angle = 120 + (hue(project.slug) % 90);
  const initials = project.title
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div
      aria-hidden="true"
      style={{ backgroundImage: `linear-gradient(${angle}deg,#14532d 0%,#0a2e18 50%,#0a0a0a 100%)` }}
      className={`border-line relative flex items-center justify-center overflow-hidden border ${className}`}
    >
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)] bg-[length:24px_24px]" />
      <span className="font-display text-signal-soft relative text-[clamp(14px,22%,44px)] font-extrabold tracking-tight">{initials || "•"}</span>
    </div>
  );
}

/** One project as a card: cover, title, summary, stack and the two ways out (demo and code). */
export function ProjectCard({ project }: { project: Project }) {
  const t = useT();
  return (
    <article className="border-line bg-card hover:[@media(hover:hover)]:border-line-3 group flex min-w-0 flex-col overflow-hidden rounded-[14px] border transition-colors">
      <Link to="/projetos/$slug" params={{ slug: project.slug }} search={{}} data-press className="flex min-w-0 flex-1 flex-col text-left">
        <ProjectCover project={project} className="aspect-[16/8] w-full border-0 border-b" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
          <div className="flex items-baseline gap-2">
            <h3 className="font-display m-0 min-w-0 flex-1 text-[15px] leading-snug font-extrabold">{project.title}</h3>
            <span className="text-dim text-xs tabular-nums">{project.date.slice(0, 4)}</span>
          </div>
          <p className="text-dim m-0 line-clamp-3 text-[13px] leading-normal">{project.summary}</p>
          {project.stack.length > 0 ? (
            <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
              {project.stack.map((t) => (
                <span key={t} className="border-line-2 text-soft rounded-full border px-2 py-px text-[11px]">{t}</span>
              ))}
            </div>
          ) : null}
        </div>
      </Link>
      {project.demo || project.repo ? (
        <div className="border-line flex gap-2 border-t px-4 py-2.5 text-xs">
          {project.demo ? (
            <a href={project.demo} target="_blank" rel="noopener noreferrer" className="text-signal-soft hover:underline">{t("projects.demo")}</a>
          ) : null}
          {project.repo ? (
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className="text-dim hover:text-foreground hover:underline">{t("projects.code")}</a>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
