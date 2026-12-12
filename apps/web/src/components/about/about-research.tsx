import { section } from "@/components/about/about-styles";
import { ABOUT } from "@/lib/about";

export function AboutResearch() {
  return (
    <section id="pesquisa" className="scroll-mt-6" aria-label="Pesquisa e desenvolvimento">
      <h2 className={section}>Pesquisa e desenvolvimento</h2>
      <ul className="m-0 grid list-none gap-4 p-0 @2xl:grid-cols-2">
        {[...ABOUT.rdProjects].sort((a, b) => b.since - a.since).map((project) => (
          <li key={project.title} className="border-line bg-card flex flex-col gap-1.5 rounded-[14px] border p-4">
            <b className="font-display text-[15px] leading-snug font-extrabold">{project.title}</b>
            <span className="text-dim text-xs">{[project.client, project.years, project.role].filter(Boolean).join(" · ")}</span>
            <span className="text-soft text-[13px] leading-normal">{project.summary}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
