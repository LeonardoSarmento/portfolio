import { isPrivatePath } from "@/lib/private-paths";

/** How long a public page may be served from the edge copy. A new post shows up on the list within this time. */
export const EDGE_TTL_SECONDS = 120;

/** Whether a request may be answered from (and stored in) the shared edge copy: a plain page read of a public address. */
export function isCacheableRequest(request: Request): boolean {
  if (request.method !== "GET" || request.headers.has("range")) {return false;}
  const { pathname, search } = new URL(request.url);
  // A query string (filters, views) changes the page, and would give a bot endless copies to fill: only the plain address is shared.
  if (search !== "") {return false;}
  // Server functions, the API proxy and the author's screens are never shared.
  if (pathname.startsWith("/_serverFn/") || isPrivatePath(pathname)) {return false;}
  // A visitor's own session would make the page theirs.
  return !/(^|;\s*)[^=]*session[^=]*=/i.test(request.headers.get("cookie") ?? "");
}

/** Whether a rendered response is worth keeping: a finished page that says nothing personal (no cookie, no `no-store`). */
export function isCacheableResponse(response: Response): boolean {
  if (response.status !== 200 || response.headers.has("set-cookie")) {return false;}
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("text/html") && !type.startsWith("application/xml") && !type.startsWith("text/plain")) {return false;}
  return !(response.headers.get("cache-control") ?? "").includes("no-store");
}

/** What the browser is told: ask again each time (the zone may otherwise add a 4-hour browser TTL to cached copies). */
export const BROWSER_CACHE_CONTROL = "public, max-age=0, must-revalidate";

/** A copy from the edge, with the header a browser should see. */
export function forBrowser(response: Response): Response {
  const copy = new Response(response.body, response);
  copy.headers.set("Cache-Control", BROWSER_CACHE_CONTROL);
  return copy;
}

/** The same response, told to be kept by the edge for `EDGE_TTL_SECONDS` (the copy stored keeps this; browsers get `forBrowser`). */
export function withEdgeTtl(response: Response): Response {
  const copy = new Response(response.body, response);
  copy.headers.set("Cache-Control", `public, max-age=0, s-maxage=${EDGE_TTL_SECONDS}`);
  return copy;
}
