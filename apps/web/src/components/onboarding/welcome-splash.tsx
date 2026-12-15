import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/react";
import { AmbientBackground } from "@/components/layout/ambient";
import { LOCALES, LOCALE_INFO } from "@/i18n/config";
import { markSeen } from "@/lib/first-visit";
import { Wax } from "@/components/onboarding/splash-art";
import { SPLASH_TIMING, css } from "@/components/onboarding/welcome-splash-css";
import { useProfile } from "@/lib/settings";

// The first visit opens on a letter. The site is a portfolio shaped like an inbox, so the welcome is
// the one e-mail every inbox starts with: a paper envelope sealed with wax, on the same dotted
// background as the site. Breaking the seal opens the flap, the letter rises, and the letter is a
// small, faithful picture of the portfolio itself: it grows to exactly the size of the screen and the
// real page is under it (the hand-off is 1:1, nothing jumps).
//
// The hand-off is the real page, not a picture of it: when the letter has risen, the page itself (the first element of
// <body>) is placed over the letter, at the letter's exact rectangle, and grows to `transform: none`. Nothing is scaled up
// from a bitmap (so nothing is blurry) and nothing is swapped at the end (so nothing pops). The timings are
// SPLASH_TIMING, taken from the HyperFrames animatic in design/splash-hyperframes.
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

// The front page in any language: "/", "/en", "/zh" (the prefixes come from the language list, not a copy of it).
const FRONT_PAGE = `^\\/(${LOCALES.map((l) => LOCALE_INFO[l].prefix).filter(Boolean).join("|")})?\\/?$`;

export const SPLASH_HEAD_SCRIPT = `try{if(/${FRONT_PAGE}/.test(location.pathname)&&localStorage.getItem('seen:splash')!=='1')document.documentElement.dataset.splash='1'}catch(e){}`;


type Phase = "closed" | "opening" | "emerging" | "done";
type Layout = "desktop" | "phone";

export function WelcomeSplash() {
  const t = useT();
  const profile = useProfile();
  const root = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const [active, setActive] = useState(true);
  const [layout, setLayout] = useState<Layout>("desktop");
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const grown = useRef<{ page: HTMLElement; before: [string, string, string, string] } | null>(null);

  // Seen already (the head script did not flag the page): nothing to show, nothing to keep.
  useEffect(() => {
    if (document.documentElement.dataset.splash !== "1") {setActive(false);}
    setLayout(window.matchMedia("(max-width: 71.99rem)").matches ? "phone" : "desktop");
  }, []);

  // The miniature is drawn at the screen's real size (1360×800 or 390×844) and scaled to fit the letter.
  useEffect(() => {
    const fit = () => {
      const stage = Math.min(layout === "phone" ? 340 : 380, window.innerWidth * 0.86, window.innerHeight * 0.62);
      const host = root.current;
      if (!host) {return;}
      // The letter has the screen's own proportions, so the page fits it 1:1, and it is as wide as the envelope can hold:
      // at most 86% of its width and at most 88% of its height (a tall screen gives a narrower letter, never one that sticks out).
      const ratio = window.innerHeight / window.innerWidth;
      const share = Math.min(0.86, (0.64 * 0.88) / ratio);
      const letterWidth = stage * share;
      host.style.setProperty("--pw", String(share));
      // The miniature is the screen's own size and shape, so the letter has the screen's proportions and the page fits it 1:1.
      host.style.setProperty("--vw", `${window.innerWidth}px`);
      host.style.setProperty("--vh", `${window.innerHeight}px`);
      host.style.setProperty("--ar", String(window.innerHeight / window.innerWidth));
      host.style.setProperty("--k", String(letterWidth / window.innerWidth));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [layout, active]);

  const finish = () => {
    timers.current.forEach(clearTimeout);
    // The page is back to its own place: drop the hand-off's temporary styles (it already is where it ends, nothing moves).
    if (grown.current) {
      const { page, before } = grown.current;
      grown.current = null;
      page.getAnimations().forEach((running) => running.cancel());
      // Back to what the page had before (nothing, today), not to a blank slate.
      [page.style.position, page.style.zIndex, page.style.transformOrigin, page.style.backgroundColor] = before;
    }
    setPhase("done");
    markSeen("splash");
    delete document.documentElement.dataset.splash;
    timers.current = [setTimeout(() => setActive(false), 260)];
  };

  // The page: the first thing in <body> that is not the splash and fills the screen.
  const pageRoot = () =>
    [...document.body.children].find((el): el is HTMLElement => el instanceof HTMLElement && el !== root.current && el.tagName !== "SCRIPT" && el.offsetHeight >= window.innerHeight * 0.9) ?? null;

  // The letter has risen: the real page takes its rectangle and grows to the screen.
  const handOff = () => {
    const el = letter.current;
    const host = root.current;
    const page = pageRoot();
    const stage = el?.closest(".sp-stage")?.getBoundingClientRect();
    if (!el || !host || !page || !stage || typeof page.animate !== "function") {
      // Nothing to hand over to: the envelope just goes away.
      setPhase("emerging");
      timers.current.push(setTimeout(finish, 600));
      return;
    }
    // The letter's rectangle once risen, from layout (not from a tilted, moving bitmap): its place in the envelope,
    // the envelope's float, minus the rise (the letter leaves by 62% of its own height).
    const floatY = Number.parseFloat(getComputedStyle(host.querySelector(".sp-env") as Element).translate.split(" ")[1] ?? "0") || 0;
    const x = stage.left + el.offsetLeft;
    const y = stage.top + el.offsetTop + floatY - el.offsetHeight * 0.62;
    const k = el.offsetWidth / window.innerWidth;
    const from = `translate(${x}px, ${y}px) scale(${k})`;
    const hidden = page.offsetHeight * SPLASH_TIMING.pocket; // still inside the envelope's pocket: not drawn yet
    const clip = (bottom: number, radius: number) => `inset(0px 0px ${bottom}px 0px round ${radius}px)`;
    const before: [string, string, string, string] = [page.style.position, page.style.zIndex, page.style.transformOrigin, page.style.backgroundColor];
    page.style.position = "relative";
    page.style.zIndex = "101"; // over the envelope (z 100)
    page.style.transformOrigin = "0 0";
    // The page is see-through (the body shows behind it): while it is over the envelope it gets the body's own colour, so the envelope is never seen through it.
    page.style.backgroundColor = getComputedStyle(document.body).backgroundColor;
    // The page grows over the whole hand-off; the clip that keeps its lower part in the pocket opens early (the envelope
    // drops away meanwhile), so the envelope is never seen in front of the page.
    page.animate(
      [{ clipPath: clip(hidden, 6 / k) }, { clipPath: clip(0, 0) }],
      { duration: SPLASH_TIMING.grow * SPLASH_TIMING.unclip, easing: "cubic-bezier(0.3, 0, 0.2, 1)", fill: "both" },
    );
    const animation = page.animate(
      [{ transform: from }, { transform: "translate(0px, 0px) scale(1)" }],
      { duration: SPLASH_TIMING.grow, easing: SPLASH_TIMING.growEase, fill: "both" },
    );
    grown.current = { page, before };
    setPhase("emerging");
    animation.finished.then(finish, () => {});
  };

  const open = () => {
    if (phase !== "closed") {return;}
    markSeen("splash"); // a reload in the middle must not show it again
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {finish(); return;}
    // The letter is a copy of the page as it is right now (same markup, same styles, same photos), drawn at the screen's size
    // and scaled down: when the real page takes its place the two are the same picture.
    const page = pageRoot();
    if (page && screen.current) {
      const copy = page.cloneNode(true) as HTMLElement;
      copy.removeAttribute("id");
      copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      copy.setAttribute("aria-hidden", "true");
      copy.inert = true;
      copy.style.cssText = "width:100%;height:100%;pointer-events:none";
      // cloneNode forgets how far each panel is scrolled (a link such as /#trajetoria opens scrolled): copy it over.
      const original = [page, ...page.querySelectorAll<HTMLElement>("*")];
      const twin = [copy, ...copy.querySelectorAll<HTMLElement>("*")];
      original.forEach((node, i) => {
        if (node.scrollTop || node.scrollLeft) {twin[i].scrollTop = node.scrollTop; twin[i].scrollLeft = node.scrollLeft;}
      });
      screen.current.replaceChildren(copy);
    }
    setPhase("opening");
    timers.current = [
      setTimeout(handOff, SPLASH_TIMING.handOff),
      setTimeout(finish, SPLASH_TIMING.handOff + SPLASH_TIMING.grow + 1500), // safety net only
    ];
  };

  // While it is up, the page behind is out of reach (keyboard and assistive tech).
  useEffect(() => {
    if (!active) {return;}
    const host = root.current;
    const behind = new Set<HTMLElement>();
    const lock = (el: Element) => {
      if (el !== host && el.tagName !== "SCRIPT" && el instanceof HTMLElement && !el.inert && document.documentElement.dataset.splash === "1") {
        el.inert = true;
        behind.add(el);
      }
    };
    [...document.body.children].forEach(lock);
    // Pieces of the page that arrive while the envelope is up (the shortcut and search panels are fetched once the page is idle) are out of reach too.
    const arrivals = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => node instanceof Element && lock(node))));
    arrivals.observe(document.body, { childList: true });
    return () => {
      arrivals.disconnect();
      behind.forEach((el) => (el.inert = false));
    };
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
    return (
    <div id="splash" ref={root} data-phase={phase} data-layout={layout} role="dialog" aria-modal="true" aria-label={t("onboarding.welcomeLabel")} className="font-ui fixed inset-0 z-[100] flex-col items-center justify-center gap-12 text-foreground">
      <style href="welcome-splash" precedence="default">{css}</style>
      <div className="sp-scrim" aria-hidden="true"><AmbientBackground /><div className="sp-aurora" /><div className="sp-rings" /></div>
      <div className="sp-head">
        <span className="sp-chip"><i />{t("onboarding.newMessage")}</span>
        <h1 className="font-display m-0 text-[28px] leading-tight font-extrabold tracking-tight md:text-[34px]">{t("onboarding.welcome")}</h1>
        <p className="text-dim m-0 max-w-[420px] text-sm leading-relaxed">{profile.tagline ?? t("onboarding.tagline")}</p>
      </div>
      <div className="sp-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="sp-shadow" aria-hidden="true" />
        <div className="sp-env">
          <div className="sp-back sp-paper" aria-hidden="true" />
          <div className="sp-lining" aria-hidden="true" />
          <div ref={letter} className="sp-letter" aria-hidden="true">
            {/* A copy of the live page is put here when the envelope is opened (see open()): the letter is the site as it is today. */}
            <div ref={screen} className="sp-screen" style={{ width: "var(--vw, 100vw)", height: "var(--vh, 100vh)", transform: "scale(var(--k, .2))" }} />
          </div>
          <div className="sp-pocket" aria-hidden="true" />
          <div className="sp-crease" aria-hidden="true" />
          <div className="sp-address" aria-hidden="true">
            <svg viewBox="0 0 170 30"><text x="0" y="22">{t("onboarding.forYou")}</text></svg>
            <span>{t("onboarding.from")}</span>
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
          {t("onboarding.open")}
        </button>
        <button type="button" onClick={finish} className="text-dim min-h-9 px-3 text-[13px] hover:text-foreground">{t("onboarding.skip")}</button>
      </div>
    </div>
  );
}
