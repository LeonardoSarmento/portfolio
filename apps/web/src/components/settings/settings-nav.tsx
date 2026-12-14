import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/react";

export type SettingsSection = { id: string; label: string };
export type SettingsGroup = { title: string; sections: Array<SettingsSection> };

/**
 * The map of the settings screen: the groups and their blocks, as links that scroll to each block. The
 * block in view is marked. On a phone it is a row of chips above the content; from a wide screen up it
 * stays at the side while the blocks scroll.
 */
export function SettingsNav({ groups }: { groups: Array<SettingsGroup> }) {
  const t = useT();
  const [current, setCurrent] = useState(groups[0]?.sections[0]?.id ?? "");
  // After a click the scroll animation passes over other blocks; the chosen one stays marked until it ends.
  const lockedUntil = useRef(0);

  useEffect(() => {
    const ids = groups.flatMap((g) => g.sections.map((s) => s.id));
    const seen = new Set<string>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {seen.add(entry.target.id);} else {seen.delete(entry.target.id);}
        }
        // The lowest block (in page order) inside the band: the last blocks, which can never reach the top, still get marked.
        const last = [...ids].reverse().find((id) => seen.has(id));
        if (last && Date.now() > lockedUntil.current) {setCurrent(last);}
      },
      { rootMargin: "-10% 0px -40% 0px" },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) {watch.observe(el);}
    }
    return () => watch.disconnect();
  }, [groups]);

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    lockedUntil.current = Date.now() + 900;
    setCurrent(id);
  };

  return (
    <nav aria-label={t("settings.navAria")} className="lg:sticky lg:top-6 lg:self-start">
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-5 lg:overflow-visible lg:pb-0">
        {groups.map((group) => (
          <div key={group.title} className="flex flex-none items-center gap-1.5 lg:flex-col lg:items-stretch lg:gap-0.5">
            <span className="text-faint hidden px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] uppercase lg:block">{group.title}</span>
            {group.sections.map((section) => (
              <button
                key={section.id}
                type="button"
                aria-current={current === section.id ? "true" : undefined}
                onClick={() => go(section.id)}
                className={`h-8 flex-none rounded-lg px-3 text-left text-[13px] whitespace-nowrap transition-colors max-lg:border ${current === section.id ? "bg-line text-foreground max-lg:border-line-3" : "text-dim hover:text-foreground max-lg:border-line"}`}
              >
                {section.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
