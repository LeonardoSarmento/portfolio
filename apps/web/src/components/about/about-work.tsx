import { TerminalIcon, WrenchIcon } from "@phosphor-icons/react";

import { useT } from "@/i18n/react";
import { useAbout } from "@/lib/about-text";
import { card } from "@/components/about/about-styles";
import { Known } from "@/components/about/known";
import { useProfile } from "@/lib/settings";

export function AboutWork() {
  const t = useT();
  const ABOUT = useAbout();
  const profile = useProfile();
  return (
    <div className="grid gap-4 @2xl:grid-cols-2">
      <section id="trabalho" className={`${card} scroll-mt-6`} aria-label={t("about.sectionWork")}>
        <h2 className="font-display m-0 mb-3 flex items-center gap-2.5 text-[15px] font-extrabold">
          <span className="bg-line text-signal-soft flex size-8 items-center justify-center rounded-lg"><TerminalIcon size={16} aria-hidden="true" /></span>
          {t("about.sectionWork")}
        </h2>
        <p className="text-soft m-0 leading-relaxed"><Known value={profile.work} placeholder={t("about.phWork")} /></p>
      </section>
      <section id="ferramentas" className={`${card} scroll-mt-6`} aria-label={t("about.sectionTools")}>
        <h2 className="font-display m-0 mb-3 flex items-center gap-2.5 text-[15px] font-extrabold">
          <span className="bg-line text-signal-soft flex size-8 items-center justify-center rounded-lg"><WrenchIcon size={16} aria-hidden="true" /></span>
          {t("about.sectionTools")}
        </h2>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {ABOUT.tools.map((tool) => (
            <li key={tool.name} className="flex items-baseline gap-2.5 text-[13px]">
              <span aria-hidden="true" className="size-[7px] flex-none translate-y-[-1px] rounded-full" style={{ background: tool.color }} />
              <b className="w-[84px] flex-none font-semibold">{tool.name}</b>
              <span className="text-dim">{tool.note}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
