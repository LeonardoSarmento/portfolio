import type { TrackInput } from "@portfolio/api/schemas/analytics";

import { ENV } from "@/env.public";

/**
 * The site's own, anonymous analytics (ADR 0040). No cookie, no third-party script: what a visitor does is
 * reported to the server, which stores it without the address. This module has no React in it; the
 * component in layout/analytics-tracker.tsx feeds it the route changes.
 */

export type Where = Pick<TrackInput, "targetKind" | "target">;

const READ_STEPS = [25, 50, 75, 100] as const;
/** Time on a page is counted only while the tab is visible, and never more than this. */
const MAX_SECONDS = 1800;
/** A visit shorter than this says nothing (a redirect, a bounce through). */
const MIN_SECONDS = 3;

/** Screens that are not the public site: the author's area, the sign-in and the design pages. */
const NOT_TRACKED = [/^\/_auth/, /^\/login/, /^\/design/];

/** The post, project or screen a route is, or null for a page that must not be counted (404, error, author area). */
export function whereOf(match: { routeId: string; params: Record<string, string>; status: string } | undefined, pathname: string): Where | null {
  // An address with no route of its own ends on the root route: that is the 404 page, not a screen of the site.
  if (!match || match.routeId === "__root__" || match.status === "notFound" || match.status === "error") {return null;}
  if (NOT_TRACKED.some((pattern) => pattern.test(match.routeId) || pattern.test(pathname))) {return null;}
  if (match.routeId === "/posts/$slug" && match.params.slug) {return { targetKind: "post", target: match.params.slug };}
  if (match.routeId === "/projetos/$slug" && match.params.slug) {return { targetKind: "project", target: match.params.slug };}
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return { targetKind: "page", target: path.toLowerCase() };
}

/** A session ends after this long without activity, or when the site's day changes (ADR 0040: nobody is followed across days). */
const SESSION_IDLE_MS = 30 * 60 * 1000;
const siteDay = (at: number) => new Date(at - 3 * 3_600_000).toISOString().slice(0, 10);

/** The session's id; a new one (and a clean slate for the entry and last-page marks) once the old one has ended. Touching it keeps it alive. */
function sessionId() {
  try {
    const now = Date.now();
    const saved = JSON.parse(sessionStorage.getItem("analytics:session") ?? "null") as { id: string; at: number } | null;
    const alive = saved && now - saved.at < SESSION_IDLE_MS && siteDay(saved.at) === siteDay(now);
    const id = alive ? saved.id : crypto.randomUUID();
    if (!alive) {
      sessionStorage.removeItem("analytics:entered");
      sessionStorage.removeItem("analytics:last");
    }
    sessionStorage.setItem("analytics:session", JSON.stringify({ id, at: now }));
    return id;
  } catch {
    // Storage blocked (or an old value): every page then looks like its own session, which only costs precision.
    return crypto.randomUUID();
  }
}

const device = () => (window.matchMedia("(max-width: 47.99rem)").matches ? "mobile" : "desktop");

/** The entry point of a session: the utm source, else the other site's host, else "direto". */
function entrySource() {
  const utm = new URLSearchParams(location.search).get("utm_source");
  if (utm) {return utm.toLowerCase().slice(0, 60);}
  try {
    const host = document.referrer ? new URL(document.referrer).host : "";
    return host && host !== location.host ? host : "direto";
  } catch {
    return "direto";
  }
}

function post(event: Omit<TrackInput, "session" | "device">) {
  const body: TrackInput = { ...event, session: sessionId(), device: device() };
  // keepalive: the last events of a page are sent while it is closing. Never throws, never shows anything.
  fetch(`${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/trpc/analytics.track`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
    keepalive: true,
  }).catch(() => {});
}

let current: Where | null = null;
/** The last page entered, across instances: the development remount and a repeated resolve must not count a page twice. */
let lastEnter = { key: "", at: 0 };
const keyOf = (where: Where) => `${where.targetKind}:${where.target}`;

/** Something the visitor used on the current page ("busca", "contato_aberto"). */
export function trackAction(name: string) {
  if (typeof window === "undefined" || !current) {return;}
  post({ type: "action", ...current, detail: name });
}

/**
 * Panels, filters and sheets live in the address (ADR 0014): a parameter that is new in the address is
 * something the visitor just used. Returns the names to report.
 */
export function actionsFromSearch(from: Record<string, unknown>, to: Record<string, unknown>): Array<string> {
  const out: Array<string> = [];
  const labels = (search: Record<string, unknown>) => search.labels ?? search.label;
  if (to.painel && to.painel !== from.painel) {out.push(`painel_${String(to.painel)}`);}
  if (to.anexo && to.anexo !== from.anexo) {out.push("anexo_aberto");}
  if (to.acoes && !from.acoes) {out.push("menu_de_acoes");}
  if (to.ficha && !from.ficha) {out.push("ficha_do_projeto");}
  if (labels(to) && labels(to) !== labels(from)) {out.push("filtro_tema");}
  if ((to.de || to.ate) && (to.de !== from.de || to.ate !== from.ate)) {out.push("filtro_periodo");}
  if (to.vista && to.vista !== from.vista) {out.push("vista");}
  return out;
}

/** A goal reached on the current page ("contact_sent"). */
export function trackConversion(name: string) {
  if (typeof window === "undefined" || !current) {return;}
  post({ type: "conversion", ...current, detail: name });
}

/** What leaves the site or downloads a file: the link, without its query string. */
function linkDetail(link: HTMLAnchorElement) {
  if (link.hasAttribute("download")) {return { type: "conversion" as const, detail: "download" };}
  const url = new URL(link.href, location.href);
  if (url.protocol === "mailto:") {return { type: "click" as const, detail: "mailto" };}
  if ((url.protocol === "http:" || url.protocol === "https:") && url.origin !== location.origin) {
    return { type: "click" as const, detail: `${url.origin}${url.pathname}`.replace(/\/$/, "").slice(0, 200) };
  }
  return null;
}

/** Starts reporting. Returns what the component needs: `enter` on every page change, `stop` on unmount. */
export function startTracking() {
  let visibleMs = 0;
  let visibleSince = document.visibilityState === "visible" ? performance.now() : null;
  let timeSent = true;
  let reached = 0;
  let lcp = 0;
  let lcpSent = false;
  let entered = false;

  const observer = typeof PerformanceObserver === "undefined" ? null : new PerformanceObserver((list) => {
    const last = list.getEntries().at(-1);
    if (last) {lcp = Math.round(last.startTime);}
  });
  try {
    observer?.observe({ type: "largest-contentful-paint", buffered: true });
  } catch {
    // An older browser without the entry type: no LCP, everything else still works.
  }

  const seconds = () => Math.round((visibleMs + (visibleSince === null ? 0 : performance.now() - visibleSince)) / 1000);

  function sendTime() {
    if (timeSent || !current) {return;}
    timeSent = true;
    const value = Math.min(MAX_SECONDS, seconds());
    if (value >= MIN_SECONDS) {post({ type: "time", ...current, value });}
  }

  /** The page's own paint time is only meaningful for the first page (a full load), and is sent once. */
  function sendLcp() {
    if (lcpSent || !current || lcp <= 0) {return;}
    lcpSent = true;
    post({ type: "vital", ...current, value: lcp, detail: "LCP" });
  }

  function enter(where: Where | null) {
    sessionId(); // renews or ends the session before anything reads its marks
    const firstOfSession = !sessionStorage.getItem("analytics:entered");
    const key = where ? keyOf(where) : "";
    const again = key !== "" && key === lastEnter.key && (Date.now() - lastEnter.at < 1500 || (current !== null && keyOf(current) === key));
    // The same page again (a repeated resolve): nothing to count and the clock keeps running.
    if (again && entered) {return;}
    // The step the visitor just took, from the page they were on (kept in the session for full page loads).
    const last = (() => {
      try { return sessionStorage.getItem("analytics:last"); } catch { return null; }
    })();
    const previous = current ? keyOf(current) : last;
    sendTime();
    sendLcp();
    entered = true;
    if (!where) {lcpSent = true;} // the paint time of a page that is not counted is nobody's
    lastEnter = { key, at: Date.now() };
    current = where;
    visibleMs = 0;
    visibleSince = document.visibilityState === "visible" ? performance.now() : null;
    reached = 0;
    timeSent = false;
    // A fresh instance on the same page (the development remount) starts its own clock but does not count a second view.
    if (!where || again) {return;}
    try { sessionStorage.setItem("analytics:last", key); } catch { /* the step is not remembered across a full load */ }
    const [fromKind, ...fromTarget] = (previous ?? "").split(":");
    if (previous && previous !== key && (fromKind === "post" || fromKind === "project" || fromKind === "page")) {
      post({ type: "nav", targetKind: fromKind, target: fromTarget.join(":"), detail: key });
    }
    post({ type: "view", ...where, detail: firstOfSession ? entrySource() : undefined });
    if (firstOfSession) {
      try {
        sessionStorage.setItem("analytics:entered", "1");
      } catch {
        // Not remembered: the next page may count as an entry too.
      }
    }
  }

  // Reading depth: how far the page's own scroller went. Only the page scrollers count (the reader and the
  // site frame, marked data-scroll-root), not a list or a sheet that happens to scroll.
  function onScroll(event: Event) {
    if (!current) {return;}
    const el = event.target instanceof Element ? event.target : null;
    if (!el?.hasAttribute("data-scroll-root")) {return;}
    const room = el.scrollHeight - el.clientHeight;
    if (room < 120) {return;}
    const depth = ((el.scrollTop + el.clientHeight) / el.scrollHeight) * 100;
    for (const step of READ_STEPS) {
      if (step > reached && depth >= step - 1) {
        reached = step;
        post({ type: "read", ...current, value: step });
      }
    }
  }

  function onClick(event: MouseEvent) {
    if (!current || !(event.target instanceof Element)) {return;}
    const link = event.target.closest("a[href]");
    const found = link instanceof HTMLAnchorElement ? linkDetail(link) : null;
    if (found) {post({ ...found, ...current });}
  }

  function hide() {
    if (visibleSince !== null) {
      visibleMs += performance.now() - visibleSince;
      visibleSince = null;
    }
    sendTime();
    sendLcp();
  }

  function onVisibility() {
    if (document.visibilityState === "hidden") {hide();}
    else {
      // Back on the page: the next span of attention is counted too.
      visibleSince = performance.now();
      if (current && timeSent) {
        timeSent = false;
        visibleMs = 0;
      }
    }
  }

  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  document.addEventListener("click", onClick, { capture: true });
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("pagehide", hide);

  return {
    enter,
    stop() {
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pagehide", hide);
      observer?.disconnect();
      sendTime();
    },
  };
}
