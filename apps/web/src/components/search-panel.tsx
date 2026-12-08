import { POSTS_SEARCH } from "@portfolio/api/schemas/post";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";

import { previewOf } from "@/lib/posts";
import { closeSearch, openSearch, useSearchOpen } from "@/lib/search-panel";
import { useTRPC } from "@/utils/trpc";

/** The term wrapped in <mark>, matched case-insensitively and literally (no regex from user text). */
function Highlight({ text, term }: { text: string; term: string }) {
  if (term.length === 0) {return text;}
  const lower = text.toLowerCase();
  const needle = term.toLowerCase();
  const parts: Array<{ text: string; hit: boolean }> = [];
  let from = 0;
  for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
    if (at > from) {parts.push({ text: text.slice(from, at), hit: false });}
    parts.push({ text: text.slice(at, at + needle.length), hit: true });
    from = at + needle.length;
  }
  if (from < text.length) {parts.push({ text: text.slice(from), hit: false });}
  return parts.map((part, i) =>
    part.hit ? (
      <mark key={i} className="bg-primary/25 rounded-sm text-inherit">
        {part.text}
      </mark>
    ) : (
      <Fragment key={i}>{part.text}</Fragment>
    ),
  );
}

// Global search (Ctrl K): posts by subject, body or label. A native <dialog> gives the focus trap
// and the backdrop; there is no open or close animation on purpose (keyboard-driven, used all day).
export function SearchPanel() {
  const isOpen = useSearchOpen();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const trpc = useTRPC();

  useHotkey("Mod+K", () => (isOpen ? closeSearch() : openSearch()), { preventDefault: true });

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (isOpen && !el.open) {el.showModal();}
    if (!isOpen && el.open) {el.close();}
  }, [isOpen]);

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);

  const ready = term.length >= POSTS_SEARCH.minTerm;
  // No retries: someone is typing and wants the answer (or the failure) now, not after 7 seconds.
  const search = useQuery({ ...trpc.post.search.queryOptions({ term }), enabled: isOpen && ready, retry: false });
  const hits = ready ? (search.data ?? []) : [];

  useEffect(() => setActive(0), [term]);

  // Keep the selected hit on screen when the arrow keys go past the visible rows.
  useEffect(() => {
    const slug = hits[active]?.slug;
    if (slug) {document.getElementById(`search-hit-${slug}`)?.scrollIntoView({ block: "nearest" });}
  }, [active, hits]);

  const go = (slug: string) => {
    closeSearch();
    void navigate({ to: "/posts/$slug", params: { slug }, search: {} });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (hits.length === 0) {return;}
      setActive((i) => (event.key === "ArrowDown" ? Math.min(i + 1, hits.length - 1) : Math.max(i - 1, 0)));
    } else if (event.key === "Enter") {
      const hit = hits[active];
      if (hit) {go(hit.slug);}
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Busca"
      onClose={closeSearch}
      onClick={(event) => {
        if (event.target === dialog.current) {closeSearch();}
      }}
      className="bg-background text-foreground m-auto mt-[12vh] w-[min(920px,calc(100vw-1.5rem))] rounded-lg border p-0 backdrop:bg-black/60"
    >
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <input
          autoFocus
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-autocomplete="list"
          aria-controls={hits.length > 0 ? "search-results" : undefined}
          aria-activedescendant={hits[active] ? `search-hit-${hits[active].slug}` : undefined}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={POSTS_SEARCH.maxTerm}
          placeholder="Buscar em posts e labels"
          className="min-w-0 flex-1 bg-transparent text-base outline-none"
        />
        <kbd className="text-muted-foreground text-xs">Esc</kbd>
      </div>
      <div aria-live="polite" className="max-h-[60vh] overflow-y-auto">
        {!ready ? (
          <p className="text-muted-foreground px-4 py-6 text-sm">Digite ao menos {POSTS_SEARCH.minTerm} caracteres.</p>
        ) : search.isError ? (
          <p role="alert" className="px-4 py-6 text-sm">Não foi possível buscar agora. Verifique a conexão e continue digitando para tentar de novo.</p>
        ) : search.isPending ? (
          <p className="text-muted-foreground px-4 py-6 text-sm">Buscando…</p>
        ) : hits.length === 0 ? (
          <p className="text-muted-foreground px-4 py-6 text-sm">Nada encontrado para “{term}”.</p>
        ) : (
          <ul id="search-results" role="listbox" aria-label="Resultados">
            {hits.map((hit, i) => (
              <li
                key={hit.id}
                id={`search-hit-${hit.slug}`}
                role="option"
                aria-selected={i === active}
                data-active={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(hit.slug)}
                className="data-[active=true]:bg-muted data-[active=true]:border-l-primary cursor-pointer border-b border-l-2 border-l-transparent px-4 py-3"
              >
                <div className="truncate text-sm font-semibold">
                  <Highlight text={hit.subject} term={term} />
                </div>
                <div className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
                  <Highlight text={previewOf(hit.excerpt)} term={term} />
                </div>
                {hit.labels.length > 0 ? (
                  <div className="text-muted-foreground mt-1 flex flex-wrap gap-1 text-[0.7rem]">
                    {hit.labels.map((label) => (
                      <span key={label} className="bg-muted rounded px-1.5 py-0.5">
                        <Highlight text={label} term={term} />
                      </span>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="text-muted-foreground flex gap-4 border-t px-4 py-2 text-xs">
        <span>↑↓ navegar</span>
        <span>Enter abrir</span>
        <span>Esc fechar</span>
      </div>
    </dialog>
  );
}
