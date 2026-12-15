// The splash's styles, as one string: the envelope, the wax seal, the letter and the hand-off to the page.
// Only transform and opacity move on the way out (see the notes at the top of welcome-splash.tsx).

const ease = "cubic-bezier(0.32, 0.72, 0, 1)";

// The numbers of the choreography, in ms. They come from the HyperFrames animatic in design/splash-hyperframes
// (the timeline there is the reference). The letter has risen when the REAL page takes its place and grows
// to the screen: no miniature is scaled up, so nothing is blurry and nothing pops at the end.
export const SPLASH_TIMING = {
  /** the flap is open (760 ms of waiting + 720 ms rise): the page leaves the envelope while the letter finishes its rise (no dead pause) */
  handOff: 1400,
  /** the real page grows from the letter's rectangle to the whole screen */
  grow: 1050,
  /** easing of that growth: a soft start from rest, a long settle */
  growEase: "cubic-bezier(0.45, 0, 0.1, 1)",
  /** the dotted background stays under the page and only goes away at the end */
  scrimDelay: 700,
  /** how much of the letter (from the bottom) is still inside the envelope's pocket when the page takes over */
  pocket: 0.38,
  /** the share of the growth during which that lower part is uncovered */
  unclip: 0.34,
} as const;
// Fine paper grain, drawn once (feTurbulence), under every paper surface.
const grain = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .2  0 0 0 .5 0'/></filter><rect width='160' height='160' filter='url(#n)'/></svg>",
)}")`;

export const css = `
#splash{display:none}
html[data-splash="1"] #splash{display:flex}
html[data-splash="1"] body{overflow:hidden}
#splash{--w:min(380px,86vw,62vh);--ar:.588;--pw:.86;--paper:#e9e3d3;--paper-2:#f1ecdf;--ink:#1a1a17;--lining:#1d6a3e}
#splash[data-layout="phone"]{--w:min(340px,86vw,62vh);--ar:2.164;--pw:.26}
/* A first guess for the phone from the first frame (the layout state is only known after hydration); fit() then sets --ar and --pw from the real screen. */
@media (max-width:71.99rem){#splash{--w:min(340px,86vw,62vh);--ar:2.164;--pw:.26}}
/* A short screen (a phone on its side): the envelope never shrinks to make room, the text around it gives way. */
@media (max-height:560px){#splash{gap:14px}.sp-head{gap:6px}.sp-head p{display:none}}
.sp-scrim{position:absolute;inset:0;background:#0a0a0a;isolation:isolate;overflow:hidden;transition:opacity 380ms ease ${SPLASH_TIMING.scrimDelay}ms}
.sp-stage{flex:none;position:relative;width:var(--w);height:calc(var(--w)*.64);perspective:1100px;touch-action:manipulation}
.sp-shadow{position:absolute;left:6%;right:6%;bottom:-26px;height:34px;border-radius:50%;background:rgba(0,0,0,.75);filter:blur(16px);transition:opacity 400ms ease}
.sp-env{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform 220ms ease-out;animation:sp-float 4.2s ease-in-out infinite}
.sp-paper{background-color:var(--paper);background-image:${grain}}
.sp-back{position:absolute;inset:0;z-index:0;border-radius:12px;box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 0 0 1px rgba(0,0,0,.25)}
.sp-lining{position:absolute;left:0;right:0;top:0;height:54%;border-radius:12px 12px 0 0;background:repeating-linear-gradient(135deg,var(--lining) 0 3px,#14502d 3px 6px);opacity:.92}
.sp-letter{position:absolute;z-index:2;left:calc((1 - var(--pw))*50%);width:calc(var(--pw)*100%);bottom:7%;aspect-ratio:calc(1 / var(--ar));border-radius:6px;overflow:hidden;background:#0a0a0a;box-shadow:0 0 0 1px #2e2e2e,0 6px 18px rgba(0,0,0,.35);transform-origin:50% 50%;transition:transform 720ms cubic-bezier(.3,.7,.2,1) 760ms}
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
/* The flap is one piece hinged on the envelope's top edge, so its point is the free end: it is the point that comes off
   first (a small lift, with the seal cracking), a beat of resistance, then the whole flap swings open and lies back. */
.sp-flap{position:absolute;left:0;right:0;top:0;height:54%;z-index:5;transform-style:preserve-3d;transform-origin:50% 0}
.sp-flap i{position:absolute;inset:0;backface-visibility:hidden;clip-path:polygon(0 0,100% 0,50% 100%);border-radius:12px 12px 0 0}
.sp-flap .face{background-color:var(--paper);background-image:linear-gradient(to bottom,rgba(255,255,255,.35),rgba(0,0,0,.07)),${grain}}
.sp-flap .under{transform:rotateX(180deg);background:repeating-linear-gradient(135deg,var(--lining) 0 3px,#14502d 3px 6px)}
@keyframes sp-flap{0%{transform:rotateX(0);animation-timing-function:cubic-bezier(.2,.8,.3,1)}20%{transform:rotateX(15deg);animation-timing-function:ease-in-out}30%{transform:rotateX(13deg);animation-timing-function:cubic-bezier(.45,.05,.2,1)}100%{transform:rotateX(180deg)}}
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
[data-phase="opening"] .sp-flap,[data-phase="emerging"] .sp-flap{z-index:1;transition:z-index 0s 620ms;animation:sp-flap 1050ms linear both}
[data-phase="opening"] .sp-letter,[data-phase="emerging"] .sp-letter{transform:translateY(calc(var(--w)*var(--pw)*var(--ar)*-.62))}
[data-phase="opening"] .sp-address,[data-phase="emerging"] .sp-address{opacity:0;transition:opacity 200ms ease}
[data-phase="opening"] .sp-env,[data-phase="emerging"] .sp-env{animation-play-state:paused}
[data-phase="opening"] .sp-light,[data-phase="emerging"] .sp-light{opacity:0}
[data-phase="emerging"] .sp-letter{opacity:0;transition:opacity 120ms linear}
/* The envelope drops away and fades as the page leaves it (it does not dissolve into the page). */
[data-phase="emerging"] .sp-env{opacity:0;transform:translateY(56px) scale(.96);transition:opacity 380ms ease-in 120ms,transform 620ms cubic-bezier(.5,0,.9,.4)}
[data-phase="emerging"] .sp-shadow{opacity:0}
[data-phase="emerging"] .sp-scrim{opacity:0}
.sp-chrome{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;transition:opacity 260ms ease}
[data-phase="opening"] .sp-chrome,[data-phase="emerging"] .sp-chrome,[data-phase="opening"] .sp-head,[data-phase="emerging"] .sp-head{opacity:0}
.sp-aurora{position:absolute;inset:0;pointer-events:none;background:radial-gradient(48% 42% at 50% 46%,rgba(74,222,128,.16),transparent 72%),radial-gradient(40% 36% at 92% 4%,rgba(74,222,128,.12),transparent 70%),radial-gradient(40% 36% at 6% 96%,rgba(34,197,94,.10),transparent 70%);animation:sp-breathe 7s ease-in-out infinite}
.sp-rings{position:absolute;left:50%;top:50%;width:min(900px,160vw);aspect-ratio:1;translate:-50% -50%;pointer-events:none;border-radius:50%;background:repeating-radial-gradient(circle at center,transparent 0 118px,rgba(74,222,128,.05) 119px 120px);mask-image:radial-gradient(circle,black 20%,transparent 68%);-webkit-mask-image:radial-gradient(circle,black 20%,transparent 68%)}
.sp-head{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;transition:opacity 260ms ease;padding:0 24px}
.sp-chip{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(74,222,128,.28);background:rgba(74,222,128,.08);color:#86efac;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600}
.sp-chip i{width:7px;height:7px;border-radius:50%;background:#4ade80;animation:sp-ping 1.8s ease-out infinite}
@keyframes sp-breathe{0%,100%{opacity:.75}50%{opacity:1}}
@keyframes sp-ping{0%{box-shadow:0 0 0 0 rgba(74,222,128,.55)}80%,100%{box-shadow:0 0 0 8px rgba(74,222,128,0)}}
@keyframes sp-float{0%,100%{translate:0 0}50%{translate:0 -6px}}
@keyframes sp-write{to{stroke-dashoffset:0;fill-opacity:1}}
#splash{transition:opacity 220ms ease}
#splash[data-phase="done"]{opacity:0;pointer-events:none}
@media (prefers-reduced-motion:reduce){
  .sp-env{animation:none;transition:none}
  .sp-flap{animation:none !important}
  .sp-aurora,.sp-chip i{animation:none}
  .sp-letter,.sp-flap,.sp-seal,.sp-seal svg,.sp-scrim,.sp-chrome,.sp-light{transition:none}
  .sp-address text{animation:none;stroke-dashoffset:0;fill-opacity:1}
}
`;
