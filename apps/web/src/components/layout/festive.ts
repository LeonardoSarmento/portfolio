import type { Festive } from "@/lib/festivities";

// The festive backgrounds: one small particle scene per festivity, drawn on the same canvas the dots use.
// A scene is a pair of functions (advance by dt seconds, draw); the runner owns the loop, the size, the
// pause while off screen and the still frame for "reduce motion". Decoration only: nothing here takes the pointer.

// `inset` is how far down the page header reaches over the canvas (0 when there is none): what hangs from the top hangs from there.
type Scene = { step: (dt: number, t: number) => void; draw: (ctx: CanvasRenderingContext2D, t: number, inset: number) => void };
type Make = (w: number, h: number) => Scene;

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(items: ReadonlyArray<T>): T => items[Math.floor(Math.random() * items.length)]!;
/** How many particles fit the area, so a big screen is not bare and a phone is not crowded. */
const count = (w: number, h: number, perPx: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, (w * h) / perPx)));

// ---- Natal: snow and a string of lights -----------------------------------------------------------

const BULBS = ["#ef4444", "#22c55e", "#facc15", "#3b82f6", "#f472b6"];

const natal: Make = (w, h) => {
  const flakes = Array.from({ length: count(w, h, 11000, 40, 190) }, () => ({
    x: rand(0, w), y: rand(0, h), r: rand(0.8, 3.4), vy: rand(18, 52), phase: rand(0, TAU), amp: rand(8, 26), drift: rand(-6, 6), a: rand(0.35, 0.9),
  }));
  const swag = Math.max(260, Math.min(420, w / 4));
  const wire = (x: number, base: number) => {
    const u = (x % swag) / swag;
    return base + 26 * 4 * u * (1 - u);
  };
  const strands = [4, 21];
  const bulbs = strands.flatMap((base, s) => {
    const out: Array<{ x: number; base: number; color: string; phase: number }> = [];
    for (let x = 18 + s * 16; x < w; x += 34) {
      out.push({ x, base, color: BULBS[(Math.floor(x / 34) + s * 2) % BULBS.length]!, phase: rand(0, TAU) });
    }
    return out;
  });
  return {
    step(dt, t) {
      for (const f of flakes) {
        f.y += f.vy * dt * (0.5 + f.r / 3.4);
        f.x += (f.drift + Math.sin(t * 0.8 + f.phase) * f.amp * 0.35) * dt;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = rand(0, w);
        }
        if (f.x < -8) {f.x = w + 8;} else if (f.x > w + 8) {f.x = -8;}
      }
    },
    draw(ctx, t, inset) {
      for (const f of flakes) {
        ctx.globalAlpha = f.a;
        ctx.fillStyle = "#e8f1ff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.fill();
        if (f.r > 2.6) {
          // The larger ones show their six arms.
          ctx.strokeStyle = "#e8f1ff";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI) / 3 + t * 0.2 + f.phase;
            ctx.moveTo(f.x - Math.cos(a) * f.r * 2, f.y - Math.sin(a) * f.r * 2);
            ctx.lineTo(f.x + Math.cos(a) * f.r * 2, f.y + Math.sin(a) * f.r * 2);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(0, inset);
      ctx.strokeStyle = "rgba(90,90,90,0.8)";
      ctx.lineWidth = 1.2;
      for (const base of strands) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {ctx.lineTo(x, wire(x, base));}
        ctx.stroke();
      }
      for (const b of bulbs) {
        const y = wire(b.x, b.base) + 6;
        const glow = 0.55 + 0.45 * Math.sin(t * 2.2 + b.phase);
        const halo = ctx.createRadialGradient(b.x, y, 0, b.x, y, 18);
        halo.addColorStop(0, b.color);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 0.34 * glow;
        ctx.fillStyle = halo;
        ctx.fillRect(b.x - 18, y - 18, 36, 36);
        ctx.globalAlpha = 0.55 + 0.45 * glow;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(b.x, y, 3.2, 4.8, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    },
  };
};

// ---- Ano Novo: fireworks ----------------------------------------------------------------------------

const SPARKS = ["#facc15", "#fde68a", "#f8fafc", "#f472b6", "#38bdf8", "#4ade80", "#fb923c"];

const anoNovo: Make = (w, h) => {
  type Rocket = { x: number; y: number; vy: number; target: number; color: string };
  type Spark = { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; max: number; color: string };
  const rockets: Array<Rocket> = [];
  let sparks: Array<Spark> = [];
  let next = 0.4;
  const stars = Array.from({ length: count(w, h, 14000, 20, 120) }, () => ({ x: rand(0, w), y: rand(0, h * 0.8), r: rand(0.5, 1.3), phase: rand(0, TAU) }));
  const burst = (x: number, y: number, color: string) => {
    const ring = Math.random() < 0.3;
    const n = Math.round(rand(46, 80) * Math.min(1.4, Math.max(0.6, w / 1200)));
    const speed = rand(110, 230);
    for (let i = 0; i < n; i++) {
      const a = ring ? (i / n) * TAU : rand(0, TAU);
      const v = ring ? speed : speed * Math.sqrt(Math.random());
      sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rand(1.1, 1.9), color: Math.random() < 0.25 ? "#f8fafc" : color });
    }
  };
  return {
    step(dt, t) {
      if (t >= next && rockets.length < 3) {
        rockets.push({ x: rand(w * 0.1, w * 0.9), y: h + 10, vy: -rand(380, 520), target: rand(h * 0.14, h * 0.5), color: pick(SPARKS) });
        next = t + rand(0.7, 2);
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]!;
        r.y += r.vy * dt;
        r.vy *= 0.992;
        if (r.y <= r.target || r.vy > -90) {
          burst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }
      const drag = 0.985 ** (dt * 60);
      for (const s of sparks) {
        s.px = s.x;
        s.py = s.y;
        s.vx *= drag;
        s.vy = s.vy * drag + 130 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life += dt;
      }
      sparks = sparks.filter((s) => s.life < s.max);
    },
    draw(ctx, t) {
      ctx.fillStyle = "#e5e7eb";
      for (const s of stars) {
        ctx.globalAlpha = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
      }
      ctx.lineCap = "round";
      for (const r of rockets) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x, r.y + 16);
        ctx.stroke();
      }
      for (const s of sparks) {
        const k = 1 - s.life / s.max;
        ctx.globalAlpha = Math.max(0, k);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.2 + k * 1.2;
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
};

// ---- Carnaval: confetti and streamers ---------------------------------------------------------------

const CONFETTI = ["#f43f5e", "#facc15", "#22c55e", "#38bdf8", "#a855f7", "#fb923c", "#ec4899"];

const carnaval: Make = (w, h) => {
  const bits = Array.from({ length: count(w, h, 7500, 60, 260) }, () => ({
    x: rand(0, w), y: rand(0, h), vy: rand(36, 110), sway: rand(10, 36), phase: rand(0, TAU), spin: rand(1.5, 5), tilt: rand(0, TAU),
    w: rand(5, 10), l: rand(3, 6), color: pick(CONFETTI), a: rand(0.55, 0.95),
  }));
  const ribbons = Array.from({ length: Math.max(3, Math.round(w / 260)) }, (_, i) => ({
    x: ((i + 0.5) / Math.max(3, Math.round(w / 260))) * w + rand(-40, 40), len: rand(h * 0.18, h * 0.38), amp: rand(10, 26), speed: rand(0.8, 1.6), phase: rand(0, TAU), color: pick(CONFETTI),
  }));
  return {
    step(dt, t) {
      for (const b of bits) {
        b.y += b.vy * dt;
        b.x += Math.sin(t * 0.9 + b.phase) * b.sway * dt;
        b.tilt += b.spin * dt;
        if (b.y > h + 12) {
          b.y = -12;
          b.x = rand(0, w);
        }
      }
    },
    draw(ctx, t) {
      ctx.lineCap = "round";
      for (const r of ribbons) {
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let y = 0; y <= r.len; y += 5) {
          const k = y / r.len;
          ctx.lineTo(r.x + Math.sin(t * r.speed + y * 0.045 + r.phase) * r.amp * (0.3 + k), y);
        }
        ctx.stroke();
      }
      for (const b of bits) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.phase + b.tilt * 0.3);
        ctx.scale(1, Math.cos(b.tilt));
        ctx.globalAlpha = b.a;
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2, -b.l / 2, b.w, b.l);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };
};

// ---- Festa junina: bunting and bonfire sparks ---------------------------------------------------------

const FLAGS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#f472b6"];

const junina: Make = (w, h) => {
  const strings = [{ base: 0, sag: 30, step: 28 }, { base: 22, sag: 24, step: 28 }];
  const swag = Math.max(300, Math.min(520, w / 3));
  const wire = (x: number, base: number, sag: number) => {
    const u = (x % swag) / swag;
    return base + sag * 4 * u * (1 - u);
  };
  const embers = Array.from({ length: count(w, h, 14000, 24, 110) }, () => ({ x: rand(0, w), y: rand(0, h), vy: rand(22, 70), sway: rand(6, 20), phase: rand(0, TAU), r: rand(0.8, 2.4), life: rand(0, 1) }));
  return {
    step(dt, t) {
      for (const e of embers) {
        e.y -= e.vy * dt;
        e.x += Math.sin(t * 1.3 + e.phase) * e.sway * dt;
        e.life += dt * 0.25;
        if (e.y < -6 || e.life > 1) {
          e.y = h + rand(0, 40);
          e.x = rand(0, w);
          e.life = 0;
        }
      }
    },
    draw(ctx, t, inset) {
      ctx.save();
      ctx.translate(0, inset);
      strings.forEach((s, si) => {
        ctx.strokeStyle = "rgba(120,100,70,0.8)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {ctx.lineTo(x, wire(x, s.base, s.sag));}
        ctx.stroke();
        for (let x = 14 + si * 14, i = 0; x < w; x += s.step, i++) {
          const y = wire(x, s.base, s.sag);
          const sway = Math.sin(t * 1.6 + i * 0.7 + si) * 3;
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = FLAGS[(i + si * 3) % FLAGS.length]!;
          ctx.beginPath();
          ctx.moveTo(x - 9, y);
          ctx.lineTo(x + 9, y);
          ctx.lineTo(x + sway, y + 22);
          ctx.closePath();
          ctx.fill();
        }
      });
      ctx.restore();
      for (const e of embers) {
        const k = Math.sin(e.life * Math.PI);
        const flick = 0.7 + 0.3 * Math.sin(t * 9 + e.phase);
        ctx.globalAlpha = Math.max(0, k * flick) * 0.85;
        ctx.fillStyle = e.life < 0.5 ? "#fb923c" : "#f97316";
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
};

// ---- Halloween: moon, bats and fireflies --------------------------------------------------------------

const batPath = (ctx: CanvasRenderingContext2D, flap: number) => {
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(-2, -8);
  ctx.lineTo(-4, -2);
  ctx.quadraticCurveTo(-14, -12 * flap, -28, -4 * flap);
  ctx.quadraticCurveTo(-22, 0, -19, 7);
  ctx.quadraticCurveTo(-14, 1, -9, 6);
  ctx.quadraticCurveTo(-4, 0, 0, 7);
  ctx.quadraticCurveTo(4, 0, 9, 6);
  ctx.quadraticCurveTo(14, 1, 19, 7);
  ctx.quadraticCurveTo(22, 0, 28, -4 * flap);
  ctx.quadraticCurveTo(14, -12 * flap, 4, -2);
  ctx.lineTo(2, -8);
  ctx.closePath();
};

const halloween: Make = (w, h) => {
  const bats = Array.from({ length: Math.max(4, Math.min(9, Math.round(w / 220))) }, () => ({
    x: rand(0, w), y: rand(h * 0.08, h * 0.7), vx: rand(28, 70) * (Math.random() < 0.5 ? -1 : 1), bob: rand(6, 18), phase: rand(0, TAU), s: rand(0.6, 1.3), speed: rand(9, 14),
  }));
  const flies = Array.from({ length: count(w, h, 16000, 20, 90) }, () => ({ x: rand(0, w), y: rand(0, h), a: rand(0, TAU), v: rand(6, 20), phase: rand(0, TAU) }));
  return {
    step(dt, t) {
      for (const b of bats) {
        b.x += b.vx * dt;
        if (b.vx > 0 && b.x > w + 40) {b.x = -40; b.y = rand(h * 0.08, h * 0.7);}
        if (b.vx < 0 && b.x < -40) {b.x = w + 40; b.y = rand(h * 0.08, h * 0.7);}
      }
      for (const f of flies) {
        f.a += Math.sin(t * 0.7 + f.phase) * dt * 1.6;
        f.x += Math.cos(f.a) * f.v * dt;
        f.y += Math.sin(f.a) * f.v * dt;
        if (f.x < -10) {f.x = w + 10;} else if (f.x > w + 10) {f.x = -10;}
        if (f.y < -10) {f.y = h + 10;} else if (f.y > h + 10) {f.y = -10;}
      }
    },
    draw(ctx, t, inset) {
      // The moon, with its halo, at the top right, below the page header.
      const mx = w - Math.min(150, w * 0.16);
      const my = inset + Math.min(90, h * 0.16);
      const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
      halo.addColorStop(0, "rgba(253,230,138,0.28)");
      halo.addColorStop(1, "rgba(253,230,138,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = halo;
      ctx.fillRect(mx - 120, my - 120, 240, 240);
      ctx.fillStyle = "rgba(254,243,199,0.85)";
      ctx.beginPath();
      ctx.arc(mx, my, 34, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(180,160,110,0.35)";
      for (const [dx, dy, r] of [[-10, -6, 7], [11, 8, 5], [-3, 14, 4]] as const) {
        ctx.beginPath();
        ctx.arc(mx + dx, my + dy, r, 0, TAU);
        ctx.fill();
      }
      for (const f of flies) {
        ctx.globalAlpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.4 + f.phase));
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(f.x, f.y, 1.8, 0, TAU);
        ctx.fill();
      }
      for (const b of bats) {
        const flap = Math.sin(t * b.speed + b.phase);
        ctx.save();
        ctx.translate(b.x, b.y + Math.sin(t * 1.4 + b.phase) * b.bob);
        ctx.scale(b.s * (b.vx > 0 ? 1 : -1), b.s);
        batPath(ctx, flap);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#2b1a45";
        ctx.fill();
        ctx.strokeStyle = "rgba(251,146,60,0.55)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };
};

// ---- Dia dos Namorados: hearts ----------------------------------------------------------------------

const HEARTS = ["#f43f5e", "#fb7185", "#ec4899", "#f9a8d4", "#e11d48"];

const heart = (ctx: CanvasRenderingContext2D, s: number) => {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.95, -s * 0.2, -s * 0.5, -s * 0.95, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.5, -s * 0.95, s * 0.95, -s * 0.2, 0, s * 0.35);
  ctx.closePath();
};

const namorados: Make = (w, h) => {
  const hearts = Array.from({ length: count(w, h, 15000, 22, 100) }, () => ({
    x: rand(0, w), y: rand(0, h), s: rand(8, 26), vy: rand(16, 54), sway: rand(10, 30), phase: rand(0, TAU), a: rand(0.2, 0.62), color: pick(HEARTS),
  }));
  return {
    step(dt, t) {
      for (const p of hearts) {
        p.y -= p.vy * dt;
        p.x += Math.sin(t * 0.8 + p.phase) * p.sway * dt;
        if (p.y < -30) {
          p.y = h + 30;
          p.x = rand(0, w);
        }
      }
    },
    draw(ctx, t) {
      for (const p of hearts) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(t * 0.9 + p.phase) * 0.25);
        const beat = 1 + 0.06 * Math.sin(t * 3 + p.phase);
        ctx.scale(beat, beat);
        heart(ctx, p.s);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };
};

const SCENES: Record<Festive, Make> = { natal, "ano-novo": anoNovo, carnaval, junina, halloween, namorados };

/**
 * Runs one festive scene on the canvas, sized to `host`. Returns the stop function. While the host is off
 * screen or the tab is hidden the loop pauses; under "reduce motion" a single still frame is drawn.
 */
export function startFestive(theme: Festive, cv: HTMLCanvasElement, host: HTMLElement, reduce: boolean, onSize?: (w: number, h: number) => void): () => void {
  const ctx = cv.getContext("2d");
  if (!ctx) {return () => {};}
  const S = { w: 0, h: 0, dpr: 1, raf: 0, visible: true, last: 0, t: 0, scene: null as Scene | null };

  const fit = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) {return false;}
    if (w !== S.w || h !== S.h || dpr !== S.dpr || !S.scene) {
      Object.assign(S, { w, h, dpr });
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      S.scene = SCENES[theme](w, h);
      onSize?.(w, h);
      if (reduce) {
        // Let the scene settle for a moment, so the still frame already has its shape.
        for (let i = 0; i < 90; i++) {S.scene.step(1 / 30, (S.t += 1 / 30));}
      }
    }
    return true;
  };

  // The page header is part of the panel but sits over the canvas: measured at each frame, because the page scrolls under it.
  const insetOf = () => {
    const header = host.querySelector("[data-ambient-inset]");
    return header ? Math.min(S.h, header.getBoundingClientRect().bottom - host.getBoundingClientRect().top) : 0;
  };

  const paint = () => {
    ctx.clearRect(0, 0, S.w, S.h);
    // Not clamped at 0: when the page scrolls the header away, the lights go with it instead of staying over the text.
    const inset = insetOf();
    if (inset < -240) {return;}
    // Nothing is drawn behind the header: it stays a clean bar, and what hangs from the top hangs from its lower edge.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.max(0, inset), S.w, S.h - Math.max(0, inset));
    ctx.clip();
    S.scene?.draw(ctx, S.t, inset);
    ctx.restore();
  };

  const frame = (now: number) => {
    S.raf = 0;
    if (!S.visible || document.hidden || !fit()) {return;}
    S.raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, S.last ? (now - S.last) / 1000 : 0.016);
    S.last = now;
    S.t += dt;
    S.scene?.step(dt, S.t);
    paint();
  };

  const wake = () => {
    S.last = 0;
    if (!S.raf && S.visible && !document.hidden) {S.raf = requestAnimationFrame(frame);}
  };

  if (reduce) {
    const still = () => {
      if (fit()) {paint();}
    };
    still();
    const resize = new ResizeObserver(() => {
      S.scene = null;
      still();
    });
    resize.observe(host);
    return () => resize.disconnect();
  }

  const seen = new IntersectionObserver((entries) => {
    S.visible = entries.at(-1)?.isIntersecting ?? true;
    wake();
  });
  seen.observe(host);
  document.addEventListener("visibilitychange", wake);
  S.raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(S.raf);
    seen.disconnect();
    document.removeEventListener("visibilitychange", wake);
  };
}
