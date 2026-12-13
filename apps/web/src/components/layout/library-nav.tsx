import { Link } from "@tanstack/react-router";

import { ICON } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";
import { useResume } from "@/lib/library";
import type { Vista } from "@/lib/library";

/** The views of the inbox (board 01, "Vistas"): the icon paths are the design's. */
export const VISTAS: ReadonlyArray<{ id: Vista; label: TextKey; d: string }> = [
  { id: "nao-lidas", label: "nav.unread", d: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 12h.01" },
  { id: "favoritos", label: "nav.starred", d: ICON.star },
  { id: "ler-depois", label: "nav.readLater", d: "M6 3h12v18l-6-4-6 4z" },
  { id: "arquivadas", label: "nav.archived", d: ICON.archive },
];

/** "Temas": the labels as plain `#text`, no dot and no count (board 01). */
export function Temas({ labels, onNavigate, touch = false, className = "" }: { labels: Array<string>; onNavigate?: () => void; /** Phone drawer: 44 px targets instead of the sidebar's 28 px. */ touch?: boolean; className?: string }) {
  const t = useT();
  if (labels.length === 0) {return null;}
  return (
    <nav aria-label={t("nav.topics")} className={className}>
      <div className="text-faint py-2 text-[11px] tracking-[0.06em] uppercase">{t("nav.topics")}</div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-0.5">
        {labels.slice(0, 8).map((l) => (
          <Link key={l} to="/posts" search={{ labels: l }} onClick={onNavigate} className={`text-foreground/85 inline-flex ${touch ? "min-h-11 text-sm" : "min-h-7 text-[13px]"} items-center hover:underline`}>
            <span className="text-faint mr-px">#</span>
            {l}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** "Continuar lendo": the post the person left in the middle, with how far they got (board 01). */
export function ContinueReading({ onNavigate, className = "" }: { onNavigate?: () => void; className?: string }) {
  const t = useT();
  const resume = useResume();
  if (!resume) {return null;}
  return (
    <Link
      to="/posts/$slug"
      params={{ slug: resume.slug }}
      search={{}}
      onClick={onNavigate}
      aria-label={t("nav.continueReadingFor", resume.subject)}
      className={`bg-card border-line block rounded-xl border px-3 py-2.5 active:scale-[0.99] ${className}`}
    >
      <div className="text-faint text-[11px] tracking-[0.06em] uppercase">{t("nav.continueReading")}</div>
      <div className="mt-1 truncate text-[13px] font-semibold">{resume.subject}</div>
      <div aria-hidden="true" className="bg-line mt-2 h-[3px] rounded-sm">
        <div className="bg-signal h-full rounded-sm" style={{ width: `${resume.ratio * 100}%` }} />
      </div>
      <div className="text-dim mt-1.5 text-xs">{t("nav.minutesLeft", resume.minutesLeft)}</div>
    </Link>
  );
}

