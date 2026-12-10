import { toast } from "@portfolio/ui/components/toast";
import { outlineOf, readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { Link, useNavigate } from "@tanstack/react-router";

import { BottomSheet } from "@/components/bottom-sheet";
import { PathIcon } from "@/components/path-icon";
import { toggleReadLater, useReadLater } from "@/lib/library";
import { archive, toggleStar, unarchive, useTriage } from "@/lib/list-state";
import { longDay } from "@/lib/dates";
import { mockAttachments } from "@/lib/mock";
import { dayOf } from "@/lib/posts";

const act = "flex min-h-[52px] items-center gap-3.5 px-1 text-[15px] text-foreground";
const squareLabel = "text-soft flex flex-col items-center gap-1.5 text-xs";
const square = "bg-[#1f1f1f] border-line-2 flex size-14 items-center justify-center rounded-2xl border text-foreground";

type Post = { slug: string; subject: string; body: string; labels: Array<string>; publishedAt: string | null };

/** Design 13: the "⋯" sheet of the phone reading screen. */
export function ActionsSheet({ open, onClose, post, onAttachments, onPanel }: { open: boolean; onClose: () => void; post: Post; onAttachments: () => void; onPanel: (p: "sumario" | "texto" | "compartilhar") => void }) {
  const navigate = useNavigate();
  const starred = useTriage().isStarred(post.slug);
  const readLater = useReadLater().has(post.slug);
  const attachments = mockAttachments(post.slug).length;
  const sections = outlineOf(post.body).filter((i) => i.depth === 2);
  const label = post.labels[0];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.replace(/[?&]acoes=true/, ""));
      toast.success("Link copiado");
    } catch {
      toast.error("Não foi possível copiar o link");
    }
    onClose();
  };
  return (
    <BottomSheet open={open} onClose={onClose} label="Ações do post">
      <div className="border-line mb-4 flex items-center gap-3 border-b pb-4">
        <div className="bg-line font-display flex size-10 flex-none items-center justify-center rounded-full font-extrabold">LS</div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{post.subject}</div>
          <div className="text-dim text-xs">{longDay(dayOf(post.publishedAt))} · {readingMinutes(post.body)} min de leitura</div>
        </div>
      </div>
      <div className="mb-[18px] grid grid-cols-4 gap-2">
        <button type="button" onClick={() => onPanel("compartilhar")} className={squareLabel}>
          <span className={square}><PathIcon d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5" size={22} /></span>Compartilhar
        </button>
        <button type="button" onClick={copy} className={squareLabel}>
          <span className={square}><PathIcon d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1" size={22} /></span>Copiar link
        </button>
        <button type="button" onClick={() => toggleStar(post.slug)} aria-pressed={starred} className={squareLabel}>
          <span className={square}><PathIcon d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z" size={22} fill={starred ? "currentColor" : "none"} className={starred ? "text-signal" : ""} /></span>Favoritar
        </button>
        <button type="button" onClick={() => { archive(post.slug); toast.success("Post arquivado", { action: { label: "Desfazer", onAction: () => unarchive(post.slug) } }); onClose(); void navigate({ to: "/", search: {} }); }} className={squareLabel}>
          <span className={square}><PathIcon d="M3 4h18v5H3zM5 9v10h14V9M10 13h4" size={22} /></span>Arquivar
        </button>
      </div>
      <div className="border-line border-t">
        <button type="button" onClick={() => { toggleReadLater(post.slug); toast.success(readLater ? "Removido de Ler depois" : "Salvo em Ler depois"); onClose(); }} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M6 3h12v18l-6-4-6 4z" size={20} className="text-dim" fill={readLater ? "currentColor" : "none"} />
          <span className="flex-1">Ler depois</span><span className="text-dim text-[13px]">{readLater ? "salvo" : ""}</span>
        </button>
        <button type="button" onClick={() => { onClose(); onAttachments(); }} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M21 12l-9 9a6 6 0 01-9-9l9-9a4 4 0 016 6l-9 9a2 2 0 01-3-3l8-8" size={20} className="text-dim" />
          <span className="flex-1">Ver anexos</span><span className="text-dim text-[13px]">{attachments}</span>
        </button>
        <button type="button" onClick={() => onPanel("sumario")} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M4 6h16M4 12h10M4 18h7" size={20} className="text-dim" />
          <span className="flex-1">Ir para seção</span><span className="text-dim text-[13px]">{sections.length}</span>
        </button>
        <button type="button" onClick={() => onPanel("texto")} className={`${act} border-line w-full border-b text-left`}>
          <PathIcon d="M4 7h16M7 7v12M17 7v12M4 19h16" size={20} className="text-dim" />
          <span className="flex-1">Ajustar texto</span>
        </button>
        {label ? (
          <Link to="/" search={{ label }} onClick={onClose} className={act}>
            <PathIcon d="M3 12V3h9l9 9-9 9z" size={20} className="text-dim" />
            <span className="flex-1">Mais posts com “{label}”</span>
          </Link>
        ) : null}
      </div>
      <button type="button" onClick={onClose} className="border-line-3 mt-3.5 flex h-[52px] w-full items-center justify-center rounded-[14px] border text-[15px] font-semibold">Cancelar</button>
    </BottomSheet>
  );
}

export type Sort = "recent" | "old" | "short";

const optRow = "flex min-h-12 items-center gap-3 text-[15px]";
const pill = (on: boolean) => `inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm ${on ? "border-[#166534] bg-[#052e16] text-signal-softer" : "border-line-3 text-soft"}`;

/** Design 12: the phone filter and sort sheet. */
export function FilterSheet({
  open,
  onClose,
  labels,
  label,
  onLabel,
  sort,
  onSort,
  unreadOnly,
  onUnreadOnly,
  count,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  labels: Array<[string, number]>;
  label?: string;
  onLabel: (label?: string) => void;
  sort: Sort;
  onSort: (s: Sort) => void;
  unreadOnly: boolean;
  onUnreadOnly: (v: boolean) => void;
  count: number;
  onClear: () => void;
}) {
  const sorts: Array<[Sort, string]> = [["recent", "Mais recentes"], ["old", "Mais antigos"], ["short", "Leitura mais curta"]];
  const head = "text-faint mb-2.5 block text-[11px] font-semibold tracking-[0.08em] uppercase";
  return (
    <BottomSheet open={open} onClose={onClose} label="Filtrar e ordenar">
      <div className="mb-[18px] flex items-center">
        <h2 className="font-display m-0 flex-1 text-xl font-extrabold">Filtrar e ordenar</h2>
        <button type="button" onClick={onClear} className="text-signal-soft flex min-h-11 items-center px-1 text-sm font-semibold">Limpar</button>
      </div>
      <span className={head}>Labels</span>
      <div className="mb-[22px] flex flex-wrap gap-2">
        {labels.map(([name, n]) => (
          <button key={name} type="button" aria-pressed={label === name} onClick={() => onLabel(label === name ? undefined : name)} className={pill(label === name)}>
            {name} <span className={`text-xs ${label === name ? "opacity-80" : "text-dim"}`}>{n}</span>
          </button>
        ))}
      </div>
      <span className={head}>Ordenar por</span>
      <div role="radiogroup" aria-label="Ordenar por" className="border-line mb-3 flex flex-col border-t">
        {sorts.map(([id, text]) => (
          <label key={id} className={`${optRow} border-line border-b`}>
            <input type="radio" name="sort" checked={sort === id} onChange={() => onSort(id)} className="sr-only" />
            <span className="flex-1">{text}</span>
            <span className={`flex size-[22px] items-center justify-center rounded-full border-2 ${sort === id ? "border-signal" : "border-[#525252]"}`}>
              {sort === id ? <span className="bg-signal size-2.5 rounded-full" /> : null}
            </span>
          </label>
        ))}
      </div>
      <label className={`${optRow} mb-[18px]`}>
        <span className="flex-1">Só não lidos</span>
        <button type="button" role="switch" aria-checked={unreadOnly} aria-label="Só não lidos" onClick={() => onUnreadOnly(!unreadOnly)} className={`relative h-7 w-[46px] flex-none rounded-full ${unreadOnly ? "bg-cta" : "bg-line-3"}`}>
          <span className={`absolute top-[3px] left-0 size-[22px] rounded-full bg-white transition-transform ${unreadOnly ? "translate-x-[21px]" : "translate-x-[3px]"}`} />
        </button>
      </label>
      <button type="button" onClick={onClose} className="bg-cta flex h-[52px] w-full items-center justify-center rounded-[14px] text-[15px] font-semibold text-white">
        Ver {count} {count === 1 ? "post" : "posts"}
      </button>
    </BottomSheet>
  );
}
