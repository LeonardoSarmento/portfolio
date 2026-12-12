import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";

import { RECOMMENDATIONS, TIPS } from "@/lib/companion";
import type { Tip } from "@/lib/companion";
import { openHelp } from "@/lib/help-panel";
import { openContact } from "@/lib/contact-sheet";
import { openSearch } from "@/lib/search-panel";

// The thin bar over the desktop shell (prototype component "Barra do companheiro"): a little bot that
// walks along it, stops, and says one tip at a time with a link to the place it talks about. Click it
// for another tip; the arrows go back and forward. It follows the pointer a little. Decoration:
// nothing here is needed to use the site, it is out of the way on a phone, and with "reduce motion"
// the bot does not bob and the tip is written whole.

const css = `
.cb *{box-sizing:border-box}
.cb svg{display:block;overflow:visible}
.cb svg *{transform-box:fill-box;transform-origin:center}
.cb .ink{fill:#151515}
.cb-rec{display:inline-flex;align-items:center;gap:8px;height:26px;padding:0 10px;border:1px solid #14532d;border-radius:999px;background:#0b1f12;color:#bbf7d0;text-decoration:none;min-width:0;max-width:236px;transition:background-color 150ms ease,border-color 150ms ease}
.cb-rec b{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#4ade80;font-weight:600;flex:none}
.cb-rec span{overflow:hidden;text-overflow:ellipsis;color:#e5e5e5;font-size:12.5px;white-space:nowrap}
.cb-bot{width:30px;height:30px;padding:0;border:0;background:transparent;cursor:pointer;flex:none;touch-action:manipulation}
.cb-bot:focus-visible,.cb-ic:focus-visible,.cb-lk:focus-visible,.cb-rec:focus-visible{outline:2px solid #4ade80;outline-offset:2px}
.cb-fig{display:block;width:100%;height:100%;transition:transform 180ms cubic-bezier(.23,1,.32,1)}
.cb-bot[data-dir="-1"] .cb-fig{transform:scaleX(-1)}
.cb .body{transform-origin:50% 100%;animation:cb-breathe 3.2s ease-in-out infinite}
.cb .eyes{animation:cb-blink 5s infinite}
@keyframes cb-breathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.03)}}
@keyframes cb-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
.cb-bot[data-walk="1"] .body{rotate:4deg;animation:cb-bob .34s ease-in-out infinite}
.cb-bot[data-walk="1"] .l1{animation:cb-step .34s ease-in-out infinite}
.cb-bot[data-walk="1"] .l2{animation:cb-step .34s ease-in-out -.17s infinite}
@keyframes cb-bob{0%,100%{translate:0 0}50%{translate:0 -2px}}
@keyframes cb-step{0%,100%{translate:0 0}50%{translate:0 -5px}}
.cb-bot[data-hop="1"] .cb-fig{animation:cb-hop .5s cubic-bezier(.23,1,.32,1)}
@keyframes cb-hop{0%,100%{translate:0 0}35%{translate:0 -10px}}
.cb-bub{display:flex;align-items:center;gap:10px;height:28px;max-width:560px;padding:0 6px 0 12px;border:1px solid #2e2e2e;border-radius:999px;background:linear-gradient(180deg,#1b1b1b,#151515);box-shadow:0 6px 20px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.04);opacity:0;pointer-events:none;transition:opacity 180ms ease;position:relative}
.cb-bub[data-on="1"]{opacity:1;pointer-events:auto}
.cb-bub::before{content:"";position:absolute;left:-5px;top:50%;width:9px;height:9px;margin-top:-5px;background:#1b1b1b;border-left:1px solid #2e2e2e;border-bottom:1px solid #2e2e2e;transform:rotate(45deg)}
.cb-txt{font-size:13px;color:#e5e5e5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cb-caret{display:inline-block;width:1px;height:13px;margin-left:1px;background:#4ade80;vertical-align:-2px;animation:cb-caret .9s steps(1) infinite}
@keyframes cb-caret{50%{opacity:0}}
.cb-lk{display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 10px;border:0;border-radius:999px;background:#14532d;color:#bbf7d0;font:inherit;font-size:12px;font-weight:600;text-decoration:none;white-space:nowrap;opacity:0;transition:opacity 180ms ease,background-color 150ms ease;cursor:pointer}
.cb-bub[data-done="1"] .cb-lk{opacity:1}
.cb-bub[data-done="1"] .cb-caret{display:none}
.cb-ic{width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:#a3a3a3;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 150ms ease,color 150ms ease}
@media (hover:hover) and (pointer:fine){.cb-lk:hover{background:#166534}.cb-ic:hover{background:#1c1c1c;color:#fafafa}.cb-rec:hover{background:#14532d;border-color:#166534}}
@media (prefers-reduced-motion:reduce){.cb *{animation:none !important}.cb-fig,.cb-bub,.cb-lk{transition:none}}
`;

const MIN_X = 360;

export function CompanionBar() {
  const root = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const bot = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const link = useRef<HTMLButtonElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const go = useRef<(delta: number, hop: boolean) => void>(() => {});
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // The tip about the page you are on is left out.
  const tips = useMemo(() => TIPS.filter((tip) => (!tip.on || pathname.startsWith(tip.on)) && (!tip.to || (tip.to === "/" ? pathname !== "/" : !pathname.startsWith(tip.to)))), [pathname]);
  const tipsRef = useRef<Array<Tip>>(tips);
  tipsRef.current = tips;
  const onLink = useRef<() => void>(() => {});

  useEffect(() => {
    const R = root.current;
    const mv = mover.current;
    const b = bot.current;
    const bub = bubble.current;
    const tx = text.current;
    const lk = link.current;
    if (!R || !mv || !b || !bub || !tx || !lk) {return;}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speed = 120;
    const rnd = (a: number, c: number) => a + Math.random() * (c - a);
    const S = { x: MIN_X, tx: MIN_X, i: Math.floor(Math.random() * Math.max(1, tipsRef.current.length)), dir: 1, walk: 0, arrived: false, hold: 0, raf: 0, last: performance.now(), t0: performance.now(), typer: 0 as unknown as ReturnType<typeof setInterval>, hover: false, vis: true, hopT: 0 as unknown as ReturnType<typeof setTimeout> };
    const width = () => R.clientWidth || 1360;
    const maxX = () => Math.max(MIN_X + 60, width() - 140 - 470);
    const pick = () => {
      let v = rnd(MIN_X, maxX());
      if (Math.abs(v - S.x) < 90) {v = S.x < (MIN_X + maxX()) / 2 ? Math.min(maxX(), S.x + 140) : Math.max(MIN_X, S.x - 140);}
      return v;
    };
    const place = () => { mv.style.transform = `translate3d(${S.x.toFixed(1)}px,0,0)`; };
    place();
    const now = () => (performance.now() - S.t0) / 1000;
    const n = () => tipsRef.current.length;

    const hide = () => { clearInterval(S.typer); bub.dataset.on = "0"; bub.dataset.done = "0"; lk.tabIndex = -1; };
    const say = () => {
      const list = tipsRef.current;
      if (list.length === 0) {return;}
      const tip = list[S.i % list.length]!;
      clearInterval(S.typer);
      tx.textContent = "";
      lk.firstElementChild!.textContent = tip.label;
      lk.dataset.i = String(S.i % list.length);
      if (counter.current) {counter.current.textContent = `${(S.i % list.length) + 1} / ${list.length}`;}
      bub.dataset.done = "0";
      bub.dataset.on = "1";
      const fin = () => { tx.textContent = tip.text; bub.dataset.done = "1"; lk.tabIndex = 0; };
      if (reduce) {fin(); return;}
      let k = 0;
      S.typer = setInterval(() => { k += 1; tx.textContent = tip.text.slice(0, k); if (k >= tip.text.length) { clearInterval(S.typer); fin(); } }, 24);
    };
    const advance = (d: number, hop: boolean) => {
      if (n() === 0) {return;}
      S.i = (S.i + d + n()) % n();
      S.tx = pick();
      S.arrived = false;
      hide();
      if (hop) { b.dataset.hop = "1"; clearTimeout(S.hopT); S.hopT = setTimeout(() => { b.dataset.hop = "0"; }, 520); }
    };
    go.current = advance;
    onLink.current = () => {
      const tip = tipsRef.current[Number(lk.dataset.i ?? 0)];
      if (!tip) {return;}
      if (tip.action === "search") {openSearch();}
      else if (tip.action === "shortcuts") {openHelp();}
      else if (tip.action === "contact") {openContact();}
      else if (tip.to) {void navigate({ to: tip.to });}
    };

    const enter = () => { S.hover = true; };
    const leave = () => { S.hover = false; S.hold = now() + 3; };
    bub.addEventListener("pointerenter", enter);
    bub.addEventListener("pointerleave", leave);
    bub.addEventListener("focusin", enter);
    bub.addEventListener("focusout", leave);
    const seen = new IntersectionObserver((entries) => { S.vis = entries[0]?.isIntersecting ?? true; });
    seen.observe(R);
    const onMove = (event: PointerEvent) => {
      const r = R.getBoundingClientRect();
      if (event.clientY < r.top || event.clientY > r.bottom || event.clientX < r.left + MIN_X || event.clientX > r.right - 160) {return;}
      if (mv.contains(event.target as Node) || S.hover) {return;}
      const target = Math.max(MIN_X, Math.min(maxX(), event.clientX - r.left - 50));
      if (Math.abs(target - S.tx) > 80 && Math.abs(target - S.x) > 120) { S.tx = target; S.arrived = false; hide(); }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const frame = (ts: number) => {
      S.raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - S.last) / 1000);
      S.last = ts;
      if (!S.vis || document.hidden || n() === 0) {return;}
      const t = now();
      const dx = S.tx - S.x;
      if (Math.abs(dx) > 1.2) {
        S.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt * (reduce ? 4 : 1));
        const d = dx > 0 ? 1 : -1;
        if (d !== S.dir) { S.dir = d; b.dataset.dir = String(d); }
        if (!S.walk) { S.walk = 1; b.dataset.walk = "1"; if (bub.dataset.on === "1") {hide();} }
        place();
      } else {
        if (S.walk) { S.walk = 0; b.dataset.walk = "0"; }
        if (!S.arrived) { S.arrived = true; say(); S.hold = t + 8; }
        else if (t > S.hold && !S.hover) {advance(1, false);}
      }
    };
    S.raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(S.raf);
      clearInterval(S.typer);
      clearTimeout(S.hopT);
      window.removeEventListener("pointermove", onMove);
      seen.disconnect();
    };
    // The tips list is read through a ref, so a change of page does not restart the walk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recommendation = RECOMMENDATIONS[0];
  const btn = "cb-ic";
  return (
    <header aria-label="Companheiro" className="hidden h-10 flex-none border-b border-line md:block">
      <style href="companion-bar" precedence="default">{css}</style>
      <div ref={root} className="cb relative h-full w-full overflow-hidden text-[#d4d4d4]" style={{ background: "linear-gradient(90deg,#0f0f0f,#121212 55%,#0f0f0f)" }}>
        {recommendation ? (
          <div className="absolute top-0 bottom-0 left-4 flex w-[330px] items-center gap-3 overflow-hidden whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.1em] text-faint">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>RECOMENDO
            </span>
            <a className="cb-rec" href={recommendation.href} target="_blank" rel="noopener noreferrer" aria-label={`Recomendação (${recommendation.kind}): ${recommendation.title}`}>
              <b>{recommendation.kind}</b><span>{recommendation.title}</span>
            </a>
          </div>
        ) : null}
        <div aria-hidden="true" className="absolute right-[140px] bottom-[5px]" style={{ left: MIN_X, borderTop: "1px dashed #262626" }} />
        <div ref={mover} className="absolute top-0 bottom-0 left-0 flex items-center gap-2.5" style={{ willChange: "transform" }}>
          <button ref={bot} type="button" className="cb-bot" data-dir="1" data-walk="0" aria-label="Companheiro. Toque para uma nova dica." onClick={() => go.current(1, true)}>
            <span className="cb-fig">
              <svg viewBox="0 0 100 100" width="30" height="30" aria-hidden="true">
                <ellipse cx="50" cy="94" rx="26" ry="4" fill="rgba(0,0,0,.4)" />
                <rect className="l1" x="31" y="72" width="13" height="19" rx="6.5" fill="#4ade80" />
                <rect className="l2" x="56" y="72" width="13" height="19" rx="6.5" fill="#4ade80" />
                <rect className="body" x="16" y="14" width="68" height="64" rx="19" fill="#4ade80" />
                <g className="eyes"><rect className="ink" x="40" y="36" width="5.5" height="13" rx="2.75" /><rect className="ink" x="60" y="36" width="5.5" height="13" rx="2.75" /></g>
              </svg>
            </span>
          </button>
          <div ref={bubble} className="cb-bub" data-on="0" data-done="0" aria-live="polite">
            <span className="cb-txt"><span ref={text} /><i className="cb-caret" aria-hidden="true" /></span>
            <button ref={link} type="button" className="cb-lk" tabIndex={-1} onClick={() => onLink.current()}>
              <span />
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
        <div className="absolute top-0 right-2.5 bottom-0 flex items-center gap-0.5">
          <span ref={counter} aria-hidden="true" className="text-faint mr-1.5 min-w-7 text-right text-[11px]" />
          <button type="button" className={btn} aria-label="Dica anterior" onClick={() => go.current(-1, false)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" className={btn} aria-label="Próxima dica" onClick={() => go.current(1, false)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
    </header>
  );
}
