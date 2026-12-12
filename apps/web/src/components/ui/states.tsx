import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/ui/bot-avatar";

// The states of design 15: empty list, loading, no results, send error, leave warning and 404.
// Each one is a piece the real screens use, and the /design/estados page shows them all together.

const btn = "inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold active:scale-[0.97]";
export const btnPrimary = `${btn} bg-cta text-white`;
export const btnGhost = `${btn} border border-line-3 text-foreground`;

/** The list has nothing to show for the current filter. */
export function EmptyListState({ label, onClear }: { label?: string; onClear: ReactNode }) {
  return (
    <div className="flex-1 px-7 py-14 text-center">
      <div className="mb-3.5 flex justify-center"><BotAvatar size={88} state="waiting" /></div>
      <h3 className="font-display m-0 mb-1.5 text-lg font-extrabold text-balance">{label ? "Nenhum e-mail com essa label" : "Nenhum e-mail aqui"}</h3>
      <p className="text-dim m-0 mb-5 leading-relaxed">
        {label ? <>Ainda não escrevi nada sobre “{label}”. Veja todos os posts ou volte em breve.</> : "Nada combina com o filtro atual."}
      </p>
      {onClear}
    </div>
  );
}

/** The list while it loads, drawn with the shape of the real rows. */
export function ListSkeleton() {
  const bar = (w: string, h: number, extra = "") => <div className={`sk ${extra}`} style={{ width: w, height: h }} />;
  const row = (title: string, lines: Array<[string, number]>, chips = false) => (
    <div className="border-b border-b-[#222] px-4 py-3.5">
      <div className="mb-2.5 flex gap-2">{bar("120px", 12)}<div className="flex-1" />{bar("40px", 12)}</div>
      <div className="mb-2">{bar(title, 14)}</div>
      {lines.map(([w, h], i) => <div key={i} className="mb-1.5">{bar(w, h)}</div>)}
      {chips ? <div className="mt-2.5 flex gap-1.5">{bar("48px", 18, "rounded-full")}{bar("48px", 18, "rounded-full")}</div> : null}
    </div>
  );
  return (
    <div aria-busy="true" aria-label="Carregando a lista" className="flex-1">
      {row("86%", [["94%", 11], ["60%", 11]], true)}
      {row("72%", [["90%", 11], ["55%", 11]])}
      {row("80%", [["92%", 11]])}
    </div>
  );
}

/** The global search found nothing. */
export function NoResultsState({ term, suggestions, action }: { term: string; suggestions: Array<ReactNode>; action: ReactNode }) {
  return (
    <div className="flex-1 px-[22px] py-7">
      <div className="mb-2.5"><BotAvatar size={56} state="waiting" /></div>
      <div className="mb-1 font-semibold">Nada encontrado para “{term}”</div>
      <div className="text-dim mb-4 text-[13px] leading-relaxed">Confira a grafia ou tente um termo mais geral.</div>
      {suggestions.length > 0 ? (
        <>
          <div className="text-faint mb-2 text-[11px] tracking-[0.06em] uppercase">Tente</div>
          <div className="mb-[18px] flex flex-wrap gap-1.5">{suggestions}</div>
        </>
      ) : null}
      {action}
    </div>
  );
}

/** The message could not be sent; what was typed is still there. */
export function SendErrorBanner() {
  return (
    <div role="alert" className="mb-4 flex gap-3 rounded-[10px] border border-[#7f1d1d] bg-[#220d0d] px-3.5 py-3">
      <BotAvatar size={34} state="blocked" color="#fca5a5" />
      <div className="text-[13px] leading-normal">
        <b className="text-[#fecaca]">Não foi possível enviar.</b>{" "}
        <span className="text-soft">Sua mensagem continua aqui, nada foi perdido. Tente de novo ou copie o e-mail.</span>
      </div>
    </div>
  );
}

/** The warning when leaving the editor with unsaved changes. */
export function LeavePrompt({ discard, save }: { discard: ReactNode; save: ReactNode }) {
  return (
    <div className="border-line-2 w-full max-w-[330px] rounded-[14px] border bg-card p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
      <div className="mb-2"><BotAvatar size={44} state="waiting" /></div>
      <h3 className="font-display m-0 mb-1.5 text-[17px] font-extrabold">Sair sem salvar?</h3>
      <p className="text-dim m-0 mb-[18px] text-[13px] leading-normal">Você tem alterações que ainda não viraram rascunho.</p>
      <div className="flex justify-end gap-2">{discard}{save}</div>
    </div>
  );
}

/** A page or an e-mail that does not exist. */
export function NotFoundState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="px-7 py-[52px] text-center">
      <div className="mb-2.5 flex justify-center"><BotAvatar size={96} state="blocked" color="#fbbf24" /></div>
      <h1 className="font-display m-0 mb-1.5 text-lg font-extrabold">{title}</h1>
      <p className="text-dim m-0 mb-5 leading-relaxed">{hint ?? "O endereço pode ter mudado. Volte para a caixa de entrada ou busque pelo assunto."}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Link to="/posts" search={{}} className={btnPrimary}>Caixa de entrada</Link>
        <button type="button" onClick={() => void import("@/lib/search-panel").then((m) => m.openSearch())} className={btnGhost}>
          Buscar <kbd className="border-line-3 rounded-sm border px-1.5 text-[11px]">Ctrl K</kbd>
        </button>
      </div>
    </div>
  );
}
