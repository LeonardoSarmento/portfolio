import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { cn } from "@/lib/utils";

/** The look of a status: which pose the companion takes and which colour the code wears. */
const TONES = {
  warning: { state: "blocked", color: "#fbbf24", code: "text-[#fbbf24]" },
  danger: { state: "blocked", color: "#f87171", code: "text-[#f87171]" },
  info: { state: "waiting", color: undefined, code: "text-signal-soft" },
} as const;

export type StatusTone = keyof typeof TONES;

/**
 * One screen for every state that is not content: a page that does not exist, one that failed, one the
 * person may not open. The companion shows the mood, `code` names the state in one word, `actions` say
 * what to do next, `children` hold what is worth knowing (the technical details).
 */
export function StatusPage({
  code,
  title,
  text,
  tone = "info",
  actions,
  children,
  className,
}: {
  code?: string;
  title: string;
  text: ReactNode;
  tone?: StatusTone;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const look = TONES[tone];
  return (
    <section aria-labelledby="status-title" data-testid="status-page" data-tone={tone} className={cn("font-ui relative isolate flex min-h-[max(60vh,100%)] w-full flex-1 items-center justify-center px-6 py-12", className)}>
      {/* Its own box, so the (zero-height, sticky) background is not a flex item that pushes the content aside. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <AmbientBackground />
      </div>
      <div className="flex w-full max-w-[460px] flex-col items-center gap-3 text-center">
        <span className="bg-card/70 border-line flex size-[112px] items-center justify-center rounded-full border shadow-[0_0_60px_rgba(74,222,128,0.08)]">
          <BotAvatar size={80} state={look.state} color={look.color} />
        </span>
        {code ? <span className={cn("text-xs font-semibold tracking-[0.14em] uppercase", look.code)}>{code}</span> : null}
        <h1 id="status-title" className="font-display m-0 text-[26px] leading-tight font-extrabold text-balance">{title}</h1>
        <p className="text-dim m-0 max-w-[400px] text-[15px] leading-relaxed text-pretty">{text}</p>
        {actions ? <div className="mt-2 flex flex-wrap justify-center gap-2.5">{actions}</div> : null}
        {children}
      </div>
    </section>
  );
}
