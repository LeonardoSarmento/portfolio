import { useT } from "@/i18n/react";
import { useAbout } from "@/lib/about-text";
import { section } from "@/components/about/about-styles";

export function AboutResearch() {
  const t = useT();
  const ABOUT = useAbout();
  return (
    <section id="pesquisa" className="scroll-mt-6" aria-label={t("about.sectionResearch")}>
      <h2 className={section}>{t("about.sectionResearch")}</h2>
      <ul className="m-0 grid list-none gap-4 p-0 @2xl:grid-cols-2">
        {[...ABOUT.rdProjects].sort((a, b) => b.since - a.since).map((project) => (
          <li key={project.title} className="border-line bg-card flex flex-col gap-1.5 rounded-[14px] border p-4">
            <b className="font-display text-[15px] leading-snug font-extrabold">{project.title}</b>
            <span className="text-dim text-xs">{[project.client, project.years, project.role === "Coordenador" ? t("about.coordinator") : t("about.member")].filter(Boolean).join(" · ")}</span>
            <span className="text-soft text-[13px] leading-normal">{project.summary}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
