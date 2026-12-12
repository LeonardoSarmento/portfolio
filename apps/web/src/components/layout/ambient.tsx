import { useEffect, useRef, useState } from "react";

import { SectionBoundary } from "@/components/structure/section-boundary";
import { FESTIVE_INFO, FESTIVES, festiveFor } from "@/lib/festivities";
import type { Festive } from "@/lib/festivities";
import { useBackground } from "@/lib/settings";
import type { Background } from "@/lib/settings";

import { startFestive } from "./festive";

// The dotted background of the main panel (prototype component "Ambient"): a 30 px grid of dim dots
// that breathe, swell under the pointer and, once in a while (every 30 to 55 s), run a ripple, a
// sweep or a small network. It is decoration: hidden from assistive tech, never takes the pointer,
// paints only while on screen, and shows still dots under "reduce motion".
//
// The author picks the look in the settings: the dots, a line grid, a soft aurora or nothing, and
// whether the occasional pulses and the reaction to the pointer run.
//
// Put it as the first child of a `relative isolate` panel. The panel may scroll: the canvas is
// sticky, so it stays behind the visible part.

const GRID = 30;
const REACH = 170;
const TAU = Math.PI * 2;

type Pulse =
  | { kind: "ripple"; t: number; life: number; speed: number; x: number; y: number }
  | { kind: "sweep"; t: number; life: number; speed: number; trail: number; dir: 1 | -1; y: number }
  | { kind: "net"; t: number; life: number; nodes: Array<{ x: number; y: number }> };

const between = (a: number, b: number) => a + Math.random() * (b - a);

/** The festivities with something hanging from the top. */
const HANGS: ReadonlySet<string> = new Set(["natal", "junina"]);

const isFestive = (mode: string): mode is Festive => (FESTIVES as ReadonlyArray<string>).includes(mode);

/** The look in effect: "auto" is the festivity of the day (known only in the browser, after mounting), or the dots. */
export function resolveMode(chosen: Background["mode"], today: Date | null): Exclude<Background["mode"], "auto"> {
  if (chosen !== "auto") {return chosen;}
  return (today && festiveFor(today)) || "dots";
}

/** The site's animated background, as the author chose it in the settings. */
export function AmbientBackground() {
  const background = useBackground();
  return (
    <SectionBoundary silent label="o fundo">
      <AmbientView {...background} />
    </SectionBoundary>
  );
}

/** The same background for a given choice: what the settings screen shows as a preview, before saving. */
export function AmbientView({ mode: chosen, pulses: withPulses, pointer: withPointer, testId = "ambient" }: Background & { testId?: string }) {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const mode = resolveMode(chosen, today);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const drawn = mode === "dots" || mode === "grid" || isFestive(mode);

  useEffect(() => {
    const cv = canvas.current;
    const host = cv?.parentElement?.parentElement;
    const ctx = cv?.getContext("2d");
    if (!cv || !host || !ctx) {
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isFestive(mode)) {
      // The garland and the bunting hang from the page header: the CSS gives the content room under them.
      if (HANGS.has(mode)) {host.dataset.lights = "";}
      const stop = startFestive(mode, cv, host, reduce, (w, h) => {
        if (glow.current) {
          glow.current.style.width = `${w}px`;
          glow.current.style.height = `${h}px`;
        }
      });
      return () => {
        stop();
        delete host.dataset.lights;
      };
    }
    const S = { w: 0, h: 0, dpr: 1, px: 0, py: 0, tx: 0, ty: 0, pin: 0, on: 0, visible: true, raf: 0, next: 3, n: Math.floor(Math.random() * 3), pulse: null as Pulse | null, t0: performance.now() };

    // The canvas is as big as the panel's visible area (not its scrollable content).
    const fit = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) {
        return false;
      }
      if (w !== S.w || h !== S.h || dpr !== S.dpr) {
        Object.assign(S, { w, h, dpr });
        cv.style.width = `${w}px`;
        cv.style.height = `${h}px`;
        if (glow.current) {
          glow.current.style.width = `${w}px`;
          glow.current.style.height = `${h}px`;
        }
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return true;
    };

    const spawn = (t: number) => {
      const kind = (["ripple", "sweep", "net"] as const)[S.n++ % 3];
      if (kind === "ripple") {
        S.pulse = { kind, t, life: 4.2, speed: 240, x: between(S.w * 0.15, S.w * 0.85), y: between(S.h * 0.15, S.h * 0.85) };
      } else if (kind === "sweep") {
        S.pulse = { kind, t, life: 3.4, speed: 760, trail: 320, dir: Math.random() < 0.5 ? 1 : -1, y: Math.round(between(2, Math.max(3, S.h / GRID - 2))) * GRID - GRID / 2 };
      } else {
        const snap = (v: number) => Math.round(v / GRID) * GRID + GRID / 2;
        const cx = snap(between(S.w * 0.2, S.w * 0.8));
        const cy = snap(between(S.h * 0.2, S.h * 0.8));
        const r0 = between(3, 4.4) * GRID;
        const nodes = Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * TAU + between(-0.25, 0.25);
          const r = r0 * between(0.55, 1);
          return { x: snap(cx + Math.cos(a) * r), y: snap(cy + Math.sin(a) * r) };
        });
        S.pulse = { kind, t, life: 5.2, nodes };
      }
    };

    // The line grid: thin lines through the same points the dots sit on.
    const lines = () => {
      ctx.strokeStyle = "rgb(46,46,46)";
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      for (let gx = GRID / 2; gx < S.w; gx += GRID) {
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, S.h);
      }
      for (let gy = GRID / 2; gy < S.h; gy += GRID) {
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(S.w, gy + 0.5);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const still = () => {
      if (!fit()) {
        return;
      }
      ctx.clearRect(0, 0, S.w, S.h);
      if (mode === "grid") {
        lines();
        return;
      }
      ctx.fillStyle = "rgb(58,58,58)";
      ctx.globalAlpha = 0.6;
      for (let gy = GRID / 2; gy < S.h; gy += GRID) {
        for (let gx = GRID / 2; gx < S.w; gx += GRID) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.25, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      // Off screen (or a hidden panel): stop asking for frames; the observer restarts the loop.
      S.raf = 0;
      if (!S.visible || document.hidden || !fit()) {
        return;
      }
      S.raf = requestAnimationFrame(frame);
      const t = (now - S.t0) / 1000;
      if (withPulses && !S.pulse && t >= S.next) {
        spawn(t);
      }
      S.px += (S.tx - S.px) * 0.16;
      S.py += (S.ty - S.py) * 0.16;
      S.pin += (S.on - S.pin) * 0.08;
      const age = S.pulse ? t - S.pulse.t : 0;
      if (S.pulse && age > S.pulse.life) {
        S.pulse = null;
        S.next = t + between(30, 55);
      }
      const pulse = S.pulse;
      const edge = pulse ? Math.min(1, age / 0.4, (pulse.life - age) / 0.9) : 0;
      ctx.clearRect(0, 0, S.w, S.h);
      if (mode === "grid") {
        lines();
      }
      for (let gy = GRID / 2; gy < S.h; gy += GRID) {
        for (let gx = GRID / 2; gx < S.w; gx += GRID) {
          let glow = 0;
          let swell = Math.sin(t * 0.6 + (gx + gy) * 0.012) * 0.16;
          let dx = 0;
          let dy = 0;
          if (S.pin > 0.01) {
            const ddx = gx - S.px;
            const ddy = gy - S.py;
            const d = Math.hypot(ddx, ddy);
            if (d < REACH) {
              const f = (1 - d / REACH) ** 2 * S.pin;
              glow += f;
              swell += f * 2;
              dx += (ddx / (d + 1)) * f * 7;
              dy += (ddy / (d + 1)) * f * 7;
            }
          }
          if (pulse?.kind === "ripple") {
            const ddx = gx - pulse.x;
            const ddy = gy - pulse.y;
            const d = Math.hypot(ddx, ddy);
            const q = (d - age * pulse.speed) / 52;
            const f = Math.exp(-q * q) * Math.min(1, Math.max(0, 1 - age / pulse.life)) * Math.min(1, age / 0.25);
            if (f > 0.01) {
              glow += f;
              swell += f * 2.3;
              dx += (ddx / (d + 1)) * f * 6;
              dy += (ddy / (d + 1)) * f * 6;
            }
          } else if (pulse?.kind === "sweep") {
            const row = Math.abs(gy - pulse.y);
            if (row < GRID * 1.6) {
              const head = age * pulse.speed;
              const along = pulse.dir > 0 ? head - gx : gx - (S.w - head);
              if (along >= 0 && along < pulse.trail) {
                const f = (1 - along / pulse.trail) ** 1.6 * (row < GRID * 0.6 ? 1 : 0.32) * edge;
                glow += f;
                swell += f * 1.8;
              }
            }
          }
          glow = Math.min(1, glow);
          // On the line grid only the points that light up are drawn; the rest is the lines.
          if (mode === "grid" && glow < 0.04) {
            continue;
          }
          ctx.fillStyle = `rgb(${Math.round(46 + 28 * glow)},${Math.round(46 + 176 * glow)},${Math.round(46 + 82 * glow)})`;
          ctx.globalAlpha = 0.55 + 0.4 * glow;
          ctx.beginPath();
          ctx.arc(gx + dx, gy + dy, Math.max(0.5, 1.25 + swell), 0, TAU);
          ctx.fill();
        }
      }
      if (pulse?.kind === "net") {
        const { nodes } = pulse;
        const count = nodes.length;
        const fade = Math.min(1, (pulse.life - age) / 1.2);
        const drawn = Math.min(1, age / 2) * count;
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 1;
        ctx.lineCap = "round";
        for (let i = 0; i < count; i++) {
          const a = nodes[i]!;
          const b = nodes[(i + 1) % count]!;
          const k = Math.min(1, Math.max(0, drawn - i));
          if (k <= 0) {
            break;
          }
          ctx.globalAlpha = 0.5 * fade;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
          ctx.stroke();
        }
        ctx.fillStyle = "#4ade80";
        for (let i = 0; i < count; i++) {
          const k = Math.min(1, Math.max(0, drawn - i + 1));
          if (k <= 0) {
            break;
          }
          ctx.globalAlpha = 0.9 * fade * k;
          ctx.beginPath();
          ctx.arc(nodes[i]!.x, nodes[i]!.y, 2.2 + 1.4 * k, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.25 * fade * k;
          ctx.beginPath();
          ctx.arc(nodes[i]!.x, nodes[i]!.y, 7 * k, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const onMove = (event: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = event.clientX - r.left;
      const y = event.clientY - r.top;
      S.on = x >= -40 && y >= -40 && x <= S.w + 40 && y <= S.h + 40 ? 1 : 0;
      S.tx = x;
      S.ty = y;
      if (S.pin < 0.01 && S.on) {
        S.px = x;
        S.py = y;
      }
    };
    const onOut = () => {
      S.on = 0;
    };

    if (reduce) {
      still();
      const resize = new ResizeObserver(still);
      resize.observe(host);
      return () => resize.disconnect();
    }
    if (withPointer) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onOut);
    }
    const seen = new IntersectionObserver((entries) => {
      S.visible = entries.at(-1)?.isIntersecting ?? true;
      if (S.visible && !S.raf) {
        S.raf = requestAnimationFrame(frame);
      }
    });
    const wake = () => {
      if (!document.hidden && S.visible && !S.raf) {
        S.raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", wake);
    seen.observe(host);
    S.raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(S.raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onOut);
      document.removeEventListener("visibilitychange", wake);
      seen.disconnect();
    };
  }, [mode, withPulses, withPointer]);

  if (mode === "none") {
    return null;
  }
  return (
    <div aria-hidden="true" className="pointer-events-none sticky top-0 z-[-1] h-0 w-full" data-testid={testId} data-mode={mode}>
      <div ref={glow} style={isFestive(mode) ? { background: FESTIVE_INFO[mode].glow } : undefined} className={isFestive(mode) ? "absolute top-0 left-0" : mode === "aurora" ? "ambient-aurora absolute top-0 left-0 h-[100svh] w-full" : "absolute top-0 left-0 bg-[radial-gradient(55%_45%_at_88%_0%,rgba(74,222,128,0.11),transparent_72%),radial-gradient(45%_40%_at_0%_100%,rgba(34,197,94,0.08),transparent_72%)]"} />
      {drawn ? <canvas ref={canvas} className="absolute top-0 left-0 block" /> : null}
    </div>
  );
}
