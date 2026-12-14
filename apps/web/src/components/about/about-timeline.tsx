import { section } from "@/components/about/about-styles";
import { useI18n } from "@/i18n/react";
import { useAbout } from "@/lib/about-text";
import { formatPeriod } from "@/lib/about";

export function AboutTimeline() {
  const { t, locale } = useI18n();
  const ABOUT = useAbout();
  return (
    <section id="trajetoria" className="scroll-mt-6" aria-label={t("about.sectionTimeline")}>
      <h2 className={section}>{t("about.sectionTimeline")}</h2>
      <ol className="m-0 flex list-none flex-col p-0">
        {ABOUT.timeline.map((item) => (
          <li key={`${item.start}-${item.title}`} className="grid grid-cols-[140px_1fr] max-sm:grid-cols-1 max-sm:gap-y-1">
            <div className={`text-xs leading-snug sm:pt-1 sm:pr-5 sm:text-right ${item.end === null ? "text-signal-soft font-semibold" : "text-dim"}`}>{formatPeriod(item, t("about.present"), locale)}</div>
            <div className="border-line relative pb-8 last:pb-0 sm:border-l sm:pl-5">
              <span aria-hidden="true" className={`absolute top-1.5 -left-[5.5px] size-2.5 rounded-full max-sm:hidden ${item.end === null ? "bg-signal" : "border-line-3 bg-background border"}`} />
              <b className="font-display block text-base font-extrabold">{item.title}</b>
              <div className="text-dim mt-0.5 text-[13px]">{[item.place, item.location].filter(Boolean).join(" · ")}</div>
              <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                {item.notes.map((note) => (
                  <li key={note} className="text-soft flex gap-2 leading-relaxed"><span aria-hidden="true" className="text-faint">–</span>{note}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
