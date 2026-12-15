import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/react";
import { AmbientBackground } from "@/components/layout/ambient";
import { LOCALES, LOCALE_INFO } from "@/i18n/config";
import { markSeen } from "@/lib/first-visit";
import { MiniDesktop, MiniPhone, Wax } from "@/components/onboarding/splash-art";
import { css } from "@/components/onboarding/welcome-splash-css";
import { useProfile } from "@/lib/settings";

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
  const [phase, setPhase] = useState<Phase>("closed");
  const [active, setActive] = useState(true);
  const [layout, setLayout] = useState<Layout>("desktop");
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  // Seen already (the head script did not flag the page): nothing to show, nothing to keep.
  useEffect(() => {
    if (document.documentElement.dataset.splash !== "1") {setActive(false);}
    setLayout(window.matchMedia("(max-width: 71.99rem)").matches ? "phone" : "desktop");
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
  const phone = layout === "phone";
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
            <div className="sp-screen" style={{ transform: "scale(var(--k, .2))" }}>
              {phone ? <MiniPhone /> : <MiniDesktop />}
            </div>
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
