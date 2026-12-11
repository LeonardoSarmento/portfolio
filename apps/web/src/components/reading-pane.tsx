import { toast } from "@portfolio/ui/components/toast";
import { outlineOf, readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { MarkdownBody } from "@/components/markdown";
import { ICON, PathIcon } from "@/components/path-icon";
import { longDay } from "@/lib/dates";
import { formatSize, usePublicAttachments } from "@/lib/attachments";
import { archive, toggleStar, unarchive, useTriage } from "@/lib/list-state";
import { saveProgress, toggleReadLater, useReadLater } from "@/lib/library";
import { markRead } from "@/lib/read-state";
import { readerVars, useReaderPrefs } from "@/lib/reader-prefs";
import { useAuthorAccess } from "@/lib/author";
import { openContact } from "@/lib/contact-sheet";
import { setPreviewAsVisitor, usePreviewAsVisitor } from "@/lib/view-as";
import { ABOUT } from "@/lib/about";
import { AUTHOR_NAME, dayOf } from "@/lib/posts";
import { cn } from "@/lib/utils";

type Full = { id: string; slug: string; subject: string; body: string; labels: Array<string>; publishedAt: string | null; cover: string | null };

const iconButton =
  "text-soft flex size-9 items-center justify-center rounded-lg hover:[@media(hover:hover)]:bg-selected active:scale-[0.97]";
const chip = "border-line-3 text-soft rounded-full border px-2 py-px text-[11px] whitespace-nowrap";

/** "Olá, mundo — bem-vindo ao meu portfólio" → "Olá, mundo": the breadcrumb keeps the short title. */
const shortTitle = (subject: string) => subject.split(/\s[—:-]\s/)[0]?.slice(0, 32) ?? subject;

/** The id of the heading nearest the top of the reading column, for the contents list. */
function useActiveHeading(ids: Array<string>) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => Boolean(e));
    if (els.length === 0) {return;}
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {setActive(visible.target.id);}
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    for (const el of els) {observer.observe(el);}
    return () => observer.disconnect();
  }, [ids.join("|")]);
  return active;
}

/**
 * Reading progress (board 45): the thin bar at the top of the phone screen follows the scroll of
 * <main>. It owns its state, so a scroll re-renders only this bar, never the post (and its
 * highlighted code); one update per frame.
 */
function ProgressBar({ scope, reset, post }: { scope: React.RefObject<HTMLElement | null>; reset: string; post: { slug: string; subject: string; body: string } }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const el = scope.current?.closest("main");
    if (!el) {return;}
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = el.scrollHeight - el.clientHeight;
      const ratio = max > 0 ? Math.min(1, el.scrollTop / max) : 0;
      setProgress(ratio);
      // "Continuar lendo" (sidebar and drawer) remembers how far the person got.
      saveProgress(post, ratio, readingMinutes(post.body));
    };
    const onScroll = () => {
      if (frame === 0) {frame = requestAnimationFrame(update);}
    };
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
    // `post` is a new object each render; `reset` (the slug) is what says the post changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, reset]);
  return (
    <div aria-hidden="true" className="bg-line h-[3px]">
      <div className="bg-signal h-full rounded-r-sm" style={{ width: `${progress * 100}%` }} />
    </div>
  );
}

/** The "Ver como" switch (Visitante / Autor), only for the author: a 200 ms pill slides between two 72 px segments. */
function ViewAs() {
  const { canPreview } = useAuthorAccess();
  const author = !usePreviewAsVisitor();
  if (!canPreview) {return null;}
  const seg = (on: boolean) => cn("relative h-[26px] w-[72px] rounded-[7px] text-xs", on ? "text-foreground" : "text-dim");
  return (
    <div role="group" aria-label="Ver como" className="bg-field-2 border-line-2 ml-1 flex flex-none items-center rounded-[9px] border p-0.5 whitespace-nowrap">
      <span className="text-faint px-2 text-[11px] max-2xl:sr-only">Ver como</span>
      <div className="relative flex">
        <span data-pill aria-hidden="true" className="bg-line absolute top-0 left-0 h-[26px] w-[72px] rounded-[7px] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)]" style={{ transform: `translateX(${author ? 72 : 0}px)` }} />
        <button type="button" onClick={() => setPreviewAsVisitor(true)} aria-pressed={!author} className={seg(!author)}>
          Visitante
        </button>
        <button type="button" onClick={() => setPreviewAsVisitor(false)} aria-pressed={author} className={seg(author)}>
          Autor
        </button>
      </div>
    </div>
  );
}

export function ReadingPane({ post, prev, next, onAttachment }: { post: Full; prev?: string; next?: string; onAttachment: (id: string) => void }) {
  const navigate = useNavigate();
  const { author: isAuthor } = useAuthorAccess();
  const triage = useTriage();
  const starred = triage.isStarred(post.slug);
  const later = useReadLater().has(post.slug);
  const archiveThis = () => {
    archive(post.slug);
    toast.success("Post arquivado", { action: { label: "Desfazer", onAction: () => unarchive(post.slug) } });
    void navigate({ to: "/posts", search: {} });
  };
  const day = dayOf(post.publishedAt);
  const outline = outlineOf(post.body).filter((i) => i.depth === 2);
  const active = useActiveHeading(outline.map((i) => i.id));
  // The cover is not an attachment to list: it has its own figure above the text.
  const attachmentsQuery = usePublicAttachments(post.slug);
  const attachments = (attachmentsQuery.data ?? []).filter((a) => a.kind !== "cover");
  const prefs = useReaderPrefs();

  const root = useRef<HTMLDivElement>(null);

  useEffect(() => markRead(post.slug), [post.slug]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copiado");
    } catch {
      toast.error("Não foi possível copiar o link");
    }
  };
  const go = (slug?: string) => slug && void navigate({ to: "/posts/$slug", params: { slug }, search: {} });

  return (
    <div ref={root} className="flex min-h-full shrink-0 flex-col">
      {/* desktop toolbar */}
      <div className="border-line text-dim hidden items-center gap-1.5 border-b px-5 py-2 text-[13px] md:flex">
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          <Link to="/posts" search={{}} className="shrink-0 hover:underline">Posts</Link>
          <span aria-hidden="true" className="shrink-0">/</span>
          <span className="text-foreground truncate">{shortTitle(post.subject)}</span>
        </span>
        <button type="button" aria-label="Favoritar" aria-pressed={starred} onClick={() => toggleStar(post.slug)} className={iconButton}>
          <PathIcon d={ICON.star} fill={starred ? "currentColor" : "none"} className={starred ? "text-signal" : ""} />
        </button>
        <button type="button" aria-label="Ler depois" aria-pressed={later} onClick={() => toggleReadLater(post.slug)} className={iconButton}>
          <PathIcon d="M6 3h12v18l-6-4-6 4z" fill={later ? "currentColor" : "none"} className={later ? "text-signal" : ""} />
        </button>
        <button type="button" aria-label="Copiar link" onClick={copyLink} className={iconButton}>
          <PathIcon d={ICON.link} />
        </button>
        <button type="button" aria-label="Arquivar" onClick={archiveThis} className={iconButton}>
          <PathIcon d={ICON.archive} />
        </button>
        {isAuthor ? (
          <Link to="/escrever/$id" params={{ id: post.id }} data-press className="border-line-3 text-foreground inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] active:scale-[0.97]">
            Editar<span className="text-dim text-[11px] max-2xl:hidden">só autor</span>
          </Link>
        ) : null}
        <ViewAs />
        <span aria-hidden="true" className="bg-line mx-1.5 h-5 w-px max-2xl:hidden" />
        <span className="flex-none text-xs whitespace-nowrap max-2xl:hidden">J ↓ &nbsp; K ↑ &nbsp; Esc</span>
      </div>

      {/* phone header: stays on top while the post scrolls, with the reading progress above it */}
      <div className="bg-background sticky top-0 z-10 md:hidden">
      <ProgressBar scope={root} reset={post.slug} post={post} />
      <header className="border-line flex items-center gap-1 border-b px-2 py-2.5">
        <Link to="/posts" search={{}} aria-label="Voltar para a caixa de entrada" className="flex size-11 items-center justify-center">
          <PathIcon d="M15 5l-7 7 7 7" size={22} strokeWidth={2} />
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, painel: "sumario" })} aria-label="Abrir o sumário" className="text-soft flex min-h-11 min-w-0 flex-1 items-center truncate px-2 text-[13px]">
          <span className="truncate">{shortTitle(post.subject)}…</span>
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, painel: "texto" })} aria-label="Ajustar texto" className="flex size-11 items-center justify-center text-[15px] font-semibold">
          Aa
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, painel: "compartilhar" })} aria-label="Compartilhar" className="flex size-11 items-center justify-center">
          <PathIcon d="M12 16V4M7 9l5-5 5 5M5 14v5h14v-5" size={20} />
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, acoes: true })} aria-label="Mais ações" className="flex size-11 items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </Link>
      </header>
      </div>

      <div className="flex items-start gap-10 px-[18px] py-5 md:px-10 md:pt-6 md:pb-10">
        <article className="min-w-0 max-w-[700px] flex-1">
          {/* cover: the one the author sent in the editor; no cover, no figure (also on the phone) */}
          {post.cover ? (
            <figure className="mb-7 hidden md:block">
              <img src={post.cover} alt={`Capa de ${post.subject}`} className="border-line aspect-[16/6] w-full rounded-[14px] border object-cover" />
              <figcaption className="text-dim mt-2 text-xs">Capa do post · 16:6</figcaption>
            </figure>
          ) : null}

          <h1 className="font-display m-0 mb-4 text-2xl leading-tight font-extrabold tracking-tight text-balance md:text-[32px] md:leading-[1.15]">{post.subject}</h1>
          <div className="border-line mb-5 flex items-center gap-3 md:mb-7 md:border-b md:pb-5">
            <BotAvatar size={40} mood="happy" still />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{AUTHOR_NAME}</div>
              <div className="text-dim text-xs tabular-nums">
                para: você · {longDay(day)} <span data-testid="reading-time">· {readingMinutes(post.body)} min de leitura</span>
              </div>
            </div>
            <span className="hidden gap-1.5 md:flex">
              {post.labels.slice(0, 3).map((l) => (
                <Link key={l} to="/posts" search={{ label: l }} className={chip}>{l}</Link>
              ))}
            </span>
          </div>

          <div style={readerVars(prefs)}>
            <MarkdownBody variant="inbox">{post.body}</MarkdownBody>
          </div>

          <div className="border-line mt-8 hidden items-center gap-3.5 rounded-[14px] border p-[18px] md:flex">
            <BotAvatar size={48} mood="happy" still />
            <div className="flex-1">
              <div className="font-semibold">{AUTHOR_NAME}</div>
              <div className="text-dim text-[13px]">{ABOUT.tagline ?? "[Uma linha sobre você]"}</div>
            </div>
            <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-10 items-center rounded-lg px-[18px] font-semibold text-white active:scale-[0.97]">Responder</button>
          </div>
        </article>

        <aside aria-label="Neste e-mail" className="sticky top-6 hidden w-[190px] flex-none text-[13px] xl:block">
          {outline.length > 0 ? (
            <>
              <div className="text-faint mb-2.5 text-[11px] tracking-[0.06em] uppercase">Neste e-mail</div>
              <div className="border-line flex flex-col gap-0.5 border-l">
                {outline.map((item) => (
                  <a key={item.id} href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined} className={cn("-ml-px px-3 py-[5px]", active === item.id ? "border-l-signal text-foreground border-l-2" : "text-dim")}>
                    {item.text}
                  </a>
                ))}
              </div>
            </>
          ) : null}
          {attachmentsQuery.isPending || attachmentsQuery.isError || attachments.length > 0 ? (
            <>
              <div className="text-faint mt-[22px] mb-2 text-[11px] tracking-[0.06em] uppercase">Anexos</div>
              {attachmentsQuery.isPending ? (
                <div className="flex flex-col gap-1.5" role="status" aria-label="Carregando os anexos">
                  <div className="bg-field-2 h-9 animate-pulse rounded-lg" />
                  <div className="bg-field-2 h-9 animate-pulse rounded-lg" />
                </div>
              ) : attachmentsQuery.isError ? (
                <button type="button" onClick={() => void attachmentsQuery.refetch()} className="text-dim border-line rounded-lg border px-2.5 py-2 text-left text-xs">
                  Não foi possível carregar os anexos. Tentar de novo
                </button>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {attachments.map((a) => (
                    <button key={a.id} type="button" onClick={() => onAttachment(a.id)} className="border-line text-foreground flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs">
                      <span className="flex-1 truncate" title={a.name}>{a.name}</span>
                      <span className="text-dim flex-none">{formatSize(a.size)}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : attachmentsQuery.data ? (
            <p className="text-dim mt-[22px] m-0 text-xs">Sem anexos neste post.</p>
          ) : null}
        </aside>
      </div>

      {/* phone footer */}
      <footer className="border-line bg-side sticky bottom-0 mt-auto flex gap-2.5 border-t px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] md:hidden">
        <button type="button" aria-label="Post anterior" disabled={!prev} onClick={() => go(prev)} className="border-line-3 flex size-12 flex-none items-center justify-center rounded-[10px] border disabled:opacity-40">
          <PathIcon d="M15 6l-6 6 6 6" size={20} strokeWidth={2} />
        </button>
        <button type="button" onClick={() => openContact()} data-press className="bg-cta flex h-12 flex-1 items-center justify-center rounded-[10px] font-semibold text-white active:scale-[0.97]">Responder</button>
        <button type="button" aria-label="Próximo post" disabled={!next} onClick={() => go(next)} className="border-line-3 flex size-12 flex-none items-center justify-center rounded-[10px] border disabled:opacity-40">
          <PathIcon d="M9 6l6 6-6 6" size={20} strokeWidth={2} />
        </button>
        <button type="button" aria-label="Arquivar" onClick={archiveThis} className="border-line-3 flex size-12 flex-none items-center justify-center rounded-[10px] border active:scale-[0.97]">
          <PathIcon d={ICON.archive} size={20} />
        </button>
      </footer>
    </div>
  );
}
