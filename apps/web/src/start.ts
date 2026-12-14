import { createMiddleware, createStart } from "@tanstack/react-start";
import { log } from "evlog";

import { privateCache } from "@/middleware/private-cache";

/** Files and framework plumbing: no value in measuring them. */
const SKIPPED = /\.[a-z0-9]{2,5}$|^\/_serverFn\/|^\/@|^\/node_modules\//i;

/**
 * Server-side health of every page the server renders (ADR 0040): which route, how long the render took
 * and how it ended. Runs for the whole request (SSR, server routes, server functions), as TanStack Start's
 * observability guide describes, and goes to evlog (Axiom in production). Visitors' behaviour is the
 * analytics router's business, not this one: nothing here is about a person.
 */
const requestHealth = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  if (SKIPPED.test(url.pathname)) {return next();}
  const started = Date.now();
  try {
    const result = await next();
    const ms = Date.now() - started;
    const status = result.response.status;
    log.info({ action: "web.render", method: request.method, path: url.pathname, status, ms, slow: ms > 1500 });
    // The browser can see it too (DevTools > Network > Timing).
    try {
      result.response.headers.set("server-timing", `render;dur=${ms}`);
    } catch {
      // Headers of this response are fixed (a redirect, a proxied body): the log above still has the number.
    }
    return result;
  } catch (error) {
    log.error({
      action: "web.render",
      method: request.method,
      path: url.pathname,
      ms: Date.now() - started,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
});

export const startInstance = createStart(() => ({
  requestMiddleware: [requestHealth, privateCache],
}));
