import { TerminalIcon, WrenchIcon } from "@phosphor-icons/react";

import { card } from "@/components/about/about-styles";
import { Known } from "@/components/about/known";
import { useProfile } from "@/lib/settings";
import { ABOUT } from "@/lib/about";

export function AboutWork() {
  const profile = useProfile();
  return (
    <div className="grid gap-4 @2xl:grid-cols-2">
      <section id="trabalho" className={`${card} scroll-mt-6`} aria-label="No que trabalho">
        <h2 className="font-display m-0 mb-3 flex items-center gap-2.5 text-[15px] font-extrabold">
          <span className="bg-line text-signal-soft flex size-8 items-center justify-center rounded-lg"><TerminalIcon size={16} aria-hidden="true" /></span>
          No que trabalho
        </h2>
        <p className="text-soft m-0 leading-relaxed"><Known value={profile.work} placeholder="Tipo de problema que gosta de resolver e como trabalha." /></p>
      </section>
      <section id="ferramentas" className={`${card} scroll-mt-6`} aria-label="Ferramentas">
        <h2 className="font-display m-0 mb-3 flex items-center gap-2.5 text-[15px] font-extrabold">
          <span className="bg-line text-signal-soft flex size-8 items-center justify-center rounded-lg"><WrenchIcon size={16} aria-hidden="true" /></span>
          Ferramentas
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
