import { useEffect, useRef, useState } from "react";

import { AmbientBackground } from "@/components/ambient";
import { BotAvatar } from "@/components/bot-avatar";
import { markSeen } from "@/lib/first-visit";
import { ABOUT } from "@/lib/about";

// The first visit opens on a letter. The site is a portfolio shaped like an inbox, so the welcome is
// the one e-mail every inbox starts with: a paper envelope sealed with wax, on the same dotted
// background as the site. Breaking the seal opens the flap, the letter rises, and the letter is a
// small, faithful picture of the portfolio itself: it grows to exactly the size of the screen and the
// real page is under it (the hand-off is 1:1, nothing jumps).
//
// Techniques borrowed from MengTo/Skills: the wax seal with a pressed mark and a rolled rim
// ("sculpt-wax-seals"), a 1:1 hand-off from the miniature to the live page ("3d-floorplan-intro"),
// ink drawn onto the address ("ink-brush-heading"), and the pointer-lit paper ("gradient-border-
// flashlight"), plus the rule of "no-ai-design-slop": every layer has a job, no glow for decoration.
//
// No flash: the markup is in the server's HTML but hidden by CSS; a script in the <head>
// (SPLASH_HEAD_SCRIPT) sets `data-splash` on <html> before the first paint when the visitor opens the
// front page ("/") and has not seen it yet. Only transform and opacity move on the way out. With
// "reduce motion" nothing is animated: opening only fades the splash. Esc or "Pular" skips it.

export const SPLASH_HEAD_SCRIPT = "try{if(location.pathname==='/'&&localStorage.getItem('seen:splash')!=='1')document.documentElement.dataset.splash='1'}catch(e){}";

const ease = "cubic-bezier(0.32, 0.72, 0, 1)";
// Fine paper grain, drawn once (feTurbulence), under every paper surface.
const grain = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .2  0 0 0 .5 0'/></filter><rect width='160' height='160' filter='url(#n)'/></svg>",
)}")`;

const css = `
#splash{display:none}
html[data-splash="1"] #splash{display:flex}
html[data-splash="1"] body{overflow:hidden}
#splash{--w:min(380px,86vw);--ar:.588;--pw:.86;--paper:#e9e3d3;--paper-2:#f1ecdf;--ink:#1a1a17;--lining:#1d6a3e}
#splash[data-layout="phone"]{--w:min(340px,86vw);--ar:2.164;--pw:.25}
.sp-scrim{position:absolute;inset:0;background:#0a0a0a;isolation:isolate;overflow:hidden;transition:opacity 700ms ease 250ms}
.sp-stage{position:relative;width:var(--w);height:calc(var(--w)*.64);perspective:1100px;touch-action:manipulation}
.sp-shadow{position:absolute;left:6%;right:6%;bottom:-26px;height:34px;border-radius:50%;background:rgba(0,0,0,.75);filter:blur(16px);transition:opacity 400ms ease}
.sp-env{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform 220ms ease-out;animation:sp-float 4.2s ease-in-out infinite}
.sp-paper{background-color:var(--paper);background-image:${grain}}
.sp-back{position:absolute;inset:0;z-index:0;border-radius:12px;box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 0 0 1px rgba(0,0,0,.25)}
.sp-lining{position:absolute;left:0;right:0;top:0;height:54%;border-radius:12px 12px 0 0;background:repeating-linear-gradient(135deg,var(--lining) 0 3px,#14502d 3px 6px);opacity:.92}
.sp-letter{position:absolute;z-index:2;left:calc((1 - var(--pw))*50%);width:calc(var(--pw)*100%);bottom:7%;aspect-ratio:calc(1 / var(--ar));border-radius:6px;overflow:hidden;background:#0a0a0a;box-shadow:0 0 0 1px #2e2e2e,0 6px 18px rgba(0,0,0,.35);transform-origin:50% 50%;transition:transform 640ms ${ease} 430ms}
.sp-screen{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;user-select:none}
.sp-pocket{position:absolute;inset:0;z-index:3;border-radius:12px;pointer-events:none;
  clip-path:polygon(0 0,50% 53%,100% 0,100% 100%,0 100%);
  background-color:var(--paper-2);background-image:linear-gradient(115deg,rgba(0,0,0,.07) 0%,transparent 38%),linear-gradient(245deg,rgba(0,0,0,.06) 0%,transparent 40%),${grain}}
.sp-crease{position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:12px;opacity:.55;
  background:linear-gradient(to top right,transparent calc(50% - .7px),rgba(60,52,30,.55) 50%,transparent calc(50% + .7px)) 0 0/50% 54% no-repeat,
             linear-gradient(to top left,transparent calc(50% - .7px),rgba(60,52,30,.55) 50%,transparent calc(50% + .7px)) 100% 0/50% 54% no-repeat}
.sp-address{position:absolute;z-index:4;left:9%;bottom:10%;color:var(--ink);pointer-events:none}
.sp-address b{display:block;font-family:var(--font-display);font-weight:800;font-size:clamp(13px,3.6vw,16px);letter-spacing:-.01em}
.sp-address span{display:block;margin-top:2px;font-size:11px;color:#55524a}
.sp-address svg{display:block;width:clamp(120px,36vw,170px);height:auto;overflow:visible;margin-bottom:3px}
.sp-address text{font-family:var(--font-display);font-weight:800;font-size:22px;fill:var(--ink);stroke:var(--ink);stroke-width:.7;paint-order:stroke;stroke-dasharray:240;stroke-dashoffset:240;fill-opacity:0;animation:sp-write 1500ms ${ease} 350ms forwards}
.sp-flap{position:absolute;left:0;right:0;top:0;height:54%;z-index:5;transform-style:preserve-3d;transform-origin:50% 0;transition:transform 560ms ${ease} 120ms}
.sp-flap i{position:absolute;inset:0;backface-visibility:hidden;clip-path:polygon(0 0,100% 0,50% 100%);border-radius:12px 12px 0 0}
.sp-flap .face{background-color:var(--paper);background-image:linear-gradient(to bottom,rgba(255,255,255,.35),rgba(0,0,0,.07)),${grain}}
.sp-flap .under{transform:rotateX(180deg);background:repeating-linear-gradient(135deg,var(--lining) 0 3px,#14502d 3px 6px)}
.sp-light{position:absolute;inset:0;z-index:6;border-radius:12px;pointer-events:none;mix-blend-mode:soft-light;opacity:0;transition:opacity 250ms ease;background:radial-gradient(260px circle at var(--px,50%) var(--py,40%),rgba(255,255,255,.75),transparent 62%)}
.sp-stage:hover .sp-light{opacity:1}
.sp-seal{position:absolute;z-index:7;left:50%;top:50%;width:21%;aspect-ratio:1;margin:-10.5% 0 0 -10.5%;transition:transform 520ms ${ease},opacity 380ms ease 200ms}
.sp-seal svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45))}
.sp-seal .l{clip-path:polygon(-20% -20%,53% -20%,47% 24%,56% 41%,46% 63%,54% 82%,49% 120%,-20% 120%)}
.sp-seal .r{clip-path:polygon(53% -20%,120% -20%,120% 120%,49% 120%,54% 82%,46% 63%,56% 41%,47% 24%)}
[data-phase="opening"] .sp-seal .l,[data-phase="emerging"] .sp-seal .l{transform:translate(-26%,34%) rotate(-24deg)}
[data-phase="opening"] .sp-seal .r,[data-phase="emerging"] .sp-seal .r{transform:translate(26%,40%) rotate(20deg)}
.sp-seal svg{transition:transform 520ms cubic-bezier(.5,0,.9,.4),opacity 380ms ease 180ms}
[data-phase="opening"] .sp-seal svg,[data-phase="emerging"] .sp-seal svg{opacity:0}
[data-phase="opening"] .sp-flap,[data-phase="emerging"] .sp-flap{transform:rotateX(180deg)}
[data-phase="opening"] .sp-flap,[data-phase="emerging"] .sp-flap{z-index:1;transition:transform 560ms ${ease} 120ms,z-index 0s 360ms}
[data-phase="opening"] .sp-letter,[data-phase="emerging"] .sp-letter{transform:translateY(calc(var(--w)*var(--pw)*var(--ar)*-.62))}
[data-phase="opening"] .sp-address,[data-phase="emerging"] .sp-address{opacity:0;transition:opacity 200ms ease}
[data-phase="opening"] .sp-env,[data-phase="emerging"] .sp-env{animation-play-state:paused}
[data-phase="opening"] .sp-light,[data-phase="emerging"] .sp-light{opacity:0}
[data-phase="emerging"] .sp-letter{z-index:9;transform:translateY(calc(var(--w)*var(--pw)*var(--ar)*-.62)) translate(var(--dx),var(--dy)) scale(var(--s));transition:transform 900ms ${ease},opacity 260ms ease 700ms;opacity:0;border-radius:0;box-shadow:none}
[data-phase="emerging"] .sp-back,[data-phase="emerging"] .sp-pocket,[data-phase="emerging"] .sp-crease,[data-phase="emerging"] .sp-lining{opacity:0;transform:translateY(26px);transition:opacity 380ms ease,transform 520ms ${ease}}
[data-phase="emerging"] .sp-flap{opacity:0;transition:opacity 300ms ease}
[data-phase="emerging"] .sp-shadow{opacity:0}
[data-phase="emerging"] .sp-scrim{opacity:0}
.sp-chrome{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;transition:opacity 260ms ease}
[data-phase="opening"] .sp-chrome,[data-phase="emerging"] .sp-chrome{opacity:0}
@keyframes sp-float{0%,100%{translate:0 0}50%{translate:0 -6px}}
@keyframes sp-write{to{stroke-dashoffset:0;fill-opacity:1}}
#splash{transition:opacity 220ms ease}
#splash[data-phase="done"]{opacity:0;pointer-events:none}
@media (prefers-reduced-motion:reduce){
  .sp-env{animation:none;transition:none}
  .sp-letter,.sp-flap,.sp-seal,.sp-seal svg,.sp-scrim,.sp-chrome,.sp-light{transition:none}
  .sp-address text{animation:none;stroke-dashoffset:0;fill-opacity:1}
  [data-phase="emerging"] .sp-letter{transition:none}
}
`;

type Phase = "closed" | "opening" | "emerging" | "done";
type Layout = "desktop" | "phone";

/** A small, true picture of the portfolio's front page (the letter inside the envelope). */
function MiniDesktop() {
  const row = (label: string, on = false) => (
    <div className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm ${on ? "bg-line text-foreground" : "text-soft"}`}><span className="bg-line-3 size-[18px] rounded" />{label}</div>
  );
  return (
    <div className="sp-screen font-ui flex flex-col bg-background text-sm text-foreground" style={{ width: 1360, height: 800 }}>
      <div className="border-line flex h-10 flex-none items-center justify-center border-b" style={{ background: "#0f0f0f" }}><span className="bg-signal h-[22px] w-[22px] rounded-md" /></div>
      <div className="flex min-h-0 flex-1">
        <div className="bg-side border-line flex w-[272px] flex-none flex-col gap-1 border-r p-3">
          <div className="mb-2 flex items-center gap-2.5"><span className="bg-signal size-8 rounded-lg" /><div><b className="font-display block leading-tight font-extrabold">Leonardo Sarmento</b><span className="text-dim text-xs">Portfólio · inbox</span></div></div>
          <div className="border-line text-dim mb-1 flex h-10 items-center rounded-[10px] border px-3.5">Buscar em tudo</div>
          {row("Posts")}{row("Projetos")}{row("Sobre", true)}{row("Contato")}{row("Arquivo")}
        </div>
        <div className="border-line flex w-[340px] flex-none flex-col border-r">
          <div className="border-line border-b px-4 py-3.5"><b className="font-display text-lg font-extrabold">Sobre</b></div>
          <div className="bg-selected border-l-signal border-line flex flex-col gap-1 border-b border-l-[3px] px-4 py-3.5"><b className="font-semibold">Leonardo Sarmento</b><span className="font-semibold">{ABOUT.headline}</span><span className="text-dim text-xs">{ABOUT.tagline}</span></div>
          <div className="border-line flex flex-col gap-1 border-b px-4 py-3.5"><b className="font-semibold">Leonardo Sarmento</b><span className="font-semibold">Currículo</span></div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-line text-dim border-b px-6 py-2.5 text-[13px]">Sobre / <span className="text-foreground">{ABOUT.headline}</span></div>
          <div className="flex flex-col gap-6 px-12 py-8">
            <div className="flex items-center gap-6">
              <BotAvatar size={112} mood="happy" still />
              <div>
                <div className="font-display mb-2 text-[36px] leading-[1.1] font-extrabold">{ABOUT.name}</div>
                <div className="text-signal-softer text-[13px]"><span className="bg-signal mr-2 inline-block size-2 rounded-full" />Disponível para {ABOUT.availableFor}</div>
              </div>
            </div>
            <p className="font-serif m-0 line-clamp-5 max-w-[640px] text-[19px] leading-[1.55]">{ABOUT.intro}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniPhone() {
  return (
    <div className="sp-screen font-ui bg-background flex flex-col text-sm text-foreground" style={{ width: 390, height: 844 }}>
      <div className="border-line flex h-14 flex-none items-center gap-3 border-b px-4"><span className="bg-line-3 size-6 rounded" /><b className="font-display font-extrabold">Leonardo Sarmento</b></div>
      <div className="flex flex-col gap-4 px-5 py-6">
        <BotAvatar size={96} mood="happy" still />
        <div className="font-display text-[32px] leading-[1.1] font-extrabold">{ABOUT.name}</div>
        <div className="text-signal-softer text-[13px]"><span className="bg-signal mr-2 inline-block size-2 rounded-full" />Disponível para {ABOUT.availableFor}</div>
        <p className="font-serif m-0 line-clamp-6 text-[17px] leading-[1.6]">{ABOUT.intro}</p>
      </div>
    </div>
  );
}

/** The wax seal: a rolled rim, a pressed face and the bot's mark cut into it, lit from the top left. */
function Wax({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="wx-body" cx=".36" cy=".3" r=".85"><stop offset="0" stopColor="#58c27d" /><stop offset=".5" stopColor="#228448" /><stop offset="1" stopColor="#0d4425" /></radialGradient>
        <radialGradient id="wx-face" cx=".4" cy=".32" r=".8"><stop offset="0" stopColor="#3da363" /><stop offset=".7" stopColor="#1c733d" /><stop offset="1" stopColor="#14562c" /></radialGradient>
      </defs>
      <path d="M50 3c9 0 14 6 22 6s17 6 17 17-6 14-6 22 6 13 4 22-11 14-18 16-12 8-19 8-11-6-20-8-17-8-19-17 4-13 4-21-6-12-3-22S25 11 33 9s8-6 17-6z" fill="url(#wx-body)" />
      <path d="M50 3c9 0 14 6 22 6s17 6 17 17-6 14-6 22 6 13 4 22-11 14-18 16-12 8-19 8-11-6-20-8-17-8-19-17 4-13 4-21-6-12-3-22S25 11 33 9s8-6 17-6z" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1.2" />
      <circle cx="50" cy="51" r="33" fill="url(#wx-face)" stroke="#0d4425" strokeWidth="1.6" />
      <circle cx="50" cy="51" r="33" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1" transform="translate(0 1.4)" />
      {/* the mark, cut in: the lit lower edge is the offset copy */}
      <g transform="translate(0 1.6)" opacity=".55"><rect x="30" y="35" width="40" height="34" rx="11" fill="none" stroke="#7be39d" strokeWidth="3" /><rect x="39" y="45" width="5" height="11" rx="2.5" fill="#7be39d" /><rect x="56" y="45" width="5" height="11" rx="2.5" fill="#7be39d" /></g>
      <rect x="30" y="35" width="40" height="34" rx="11" fill="none" stroke="#0a3a1d" strokeWidth="3" />
      <rect x="39" y="45" width="5" height="11" rx="2.5" fill="#0a3a1d" /><rect x="56" y="45" width="5" height="11" rx="2.5" fill="#0a3a1d" />
    </svg>
  );
}

export function WelcomeSplash() {
  const root = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const [active, setActive] = useState(true);
  const [layout, setLayout] = useState<Layout>("desktop");
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  // Seen already (the head script did not flag the page): nothing to show, nothing to keep.
  useEffect(() => {
    if (document.documentElement.dataset.splash !== "1") {setActive(false);}
    setLayout(window.matchMedia("(max-width: 47.99rem)").matches ? "phone" : "desktop");
  }, []);

  // The miniature is drawn at the screen's real size (1360×800 or 390×844) and scaled to fit the letter.
  useEffect(() => {
    const fit = () => {
      const stage = Math.min(layout === "phone" ? 340 : 380, window.innerWidth * 0.86);
      const letterWidth = stage * (layout === "phone" ? 0.25 : 0.86);
      root.current?.style.setProperty("--k", String(letterWidth / (layout === "phone" ? 390 : 1360)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [layout, active]);

  const finish = () => {
    timers.current.forEach(clearTimeout);
    setPhase("done");
    markSeen("splash");
    delete document.documentElement.dataset.splash;
    timers.current = [setTimeout(() => setActive(false), 260)];
  };

  const open = () => {
    if (phase !== "closed") {return;}
    markSeen("splash"); // a reload in the middle must not show it again
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {finish(); return;}
    setPhase("opening");
    // Once the letter has risen and everything is still, measure it: the hand-off to the real page is
    // exact (the miniature's centre goes to the screen's centre and it grows to cover the screen).
    timers.current = [
      setTimeout(() => {
        const el = letter.current;
        if (el && root.current) {
          const r = el.getBoundingClientRect(); // risen, not yet scaled
          root.current.style.setProperty("--dx", `${window.innerWidth / 2 - (r.left + r.width / 2)}px`);
          root.current.style.setProperty("--dy", `${window.innerHeight / 2 - (r.top + r.height / 2)}px`);
          root.current.style.setProperty("--s", String(Math.max(window.innerWidth / r.width, window.innerHeight / r.height)));
        }
        setPhase("emerging");
      }, 1350),
      setTimeout(finish, 2450),
    ];
  };

  // While it is up, the page behind is out of reach (keyboard and assistive tech).
  useEffect(() => {
    if (!active) {return;}
    const host = root.current;
    const behind = [...document.body.children].filter((el) => el !== host && el.tagName !== "SCRIPT" && !(el as HTMLElement).inert);
    if (document.documentElement.dataset.splash === "1") {behind.forEach((el) => ((el as HTMLElement).inert = true));}
    return () => behind.forEach((el) => ((el as HTMLElement).inert = false));
  }, [active]);

  useEffect(() => {
    if (!active) {return;}
    const onKey = (event: KeyboardEvent) => {
      if (document.documentElement.dataset.splash === "1" && event.key === "Escape") {finish();}
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); timers.current.forEach(clearTimeout); };
    // finish() only reads refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (phase === "closed" && document.documentElement.dataset.splash === "1") {document.getElementById("splash-open")?.focus();}
  }, [phase, active]);

  // The paper is lit by the pointer and leans a little towards it (fine pointers only).
  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || phase !== "closed") {return;}
    const r = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width;
    const y = (event.clientY - r.top) / r.height;
    const el = event.currentTarget;
    el.style.setProperty("--px", `${x * 100}%`);
    el.style.setProperty("--py", `${y * 100}%`);
    el.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
  };
  const onLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--rx", "0deg");
    event.currentTarget.style.setProperty("--ry", "0deg");
  };

  if (!active) {return null;}
  const phone = layout === "phone";
    return (
    <div id="splash" ref={root} data-phase={phase} data-layout={layout} role="dialog" aria-modal="true" aria-label="Boas-vindas" className="font-ui fixed inset-0 z-[100] flex-col items-center justify-center gap-12 text-foreground">
      <style href="welcome-splash" precedence="default">{css}</style>
      <div className="sp-scrim" aria-hidden="true"><AmbientBackground /></div>
      <div className="sp-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="sp-shadow" aria-hidden="true" />
        <div className="sp-env">
          <div className="sp-back sp-paper" aria-hidden="true" />
          <div className="sp-lining" aria-hidden="true" />
          <div ref={letter} className="sp-letter" aria-hidden="true">
            <div className="sp-screen" style={{ transform: "scale(var(--k, .2))" }}>
              {phone ? <MiniPhone /> : <MiniDesktop />}
            </div>
          </div>
          <div className="sp-pocket" aria-hidden="true" />
          <div className="sp-crease" aria-hidden="true" />
          <div className="sp-address" aria-hidden="true">
            <svg viewBox="0 0 170 30"><text x="0" y="22">Para você</text></svg>
            <span>De Leonardo Sarmento · Portfólio</span>
          </div>
          <div className="sp-flap" aria-hidden="true"><i className="face" /><i className="under" /></div>
          <div className="sp-light" aria-hidden="true" />
          <div className="sp-seal" aria-hidden="true"><Wax className="l" /><Wax className="r" /></div>
        </div>
      </div>
      <div className="sp-chrome">
        <button
          id="splash-open"
          type="button"
          onClick={open}
          className="bg-cta inline-flex h-11 items-center gap-2 rounded-[10px] px-6 text-[15px] font-semibold text-white transition-[transform] active:scale-[0.97]"
        >
          Abrir a mensagem
        </button>
        <button type="button" onClick={finish} className="text-dim min-h-9 px-3 text-[13px] hover:text-foreground">Pular</button>
      </div>
    </div>
  );
}
