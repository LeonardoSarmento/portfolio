import handler from "@tanstack/react-start/server-entry";
import { createAxiomDrain } from "evlog/axiom";
import { initWorkersLogger, withEvlog } from "evlog/workers";

import { forBrowser, isCacheableRequest, isCacheableResponse, withEdgeTtl } from "@/lib/edge-cache";

initWorkersLogger({ env: { service: "portfolio-web" } });

// evlog reads Axiom's keys from process.env: with no keys (local development leaves them empty on purpose) there is
// nowhere to send the logs, so the drain is not attached instead of warning on every request. Logs still print.
const axiomConfigured = Boolean(process.env.AXIOM_API_KEY && process.env.AXIOM_DATASET);

// The Worker has a few milliseconds of CPU per request (error 1102 beyond it) and rendering a page is most of that. Public
// pages are the same for everyone, so a rendered copy is kept at the edge for a short time and the next visitors skip the render.
const edge = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default;

/** The kept copy of a page, or null. The cache is an optimisation: when it is missing or fails (local development), the page is simply drawn. */
async function fromEdge(request: Request): Promise<Response | null> {
  try {
    return (await edge?.match(request)) ?? null;
  } catch {
    return null;
  }
}

async function toEdge(request: Request, response: Response): Promise<void> {
  try {
    await edge?.put(request, response);
  } catch {
    // Not stored: the next visitor gets a fresh page.
  }
}

async function render(request: Request): Promise<Response> {
  if (!edge || !isCacheableRequest(request)) {
    return handler.fetch(request);
  }
  const hit = await fromEdge(request);
  if (hit) {
    return forBrowser(hit);
  }
  const response = await handler.fetch(request);
  if (!isCacheableResponse(response)) {
    return response;
  }
  // The page is read once into memory (it is small) so the stored copy and the answer are independent: no stream is split,
  // so neither can wait on the other.
  const page = await response.arrayBuffer();
  await toEdge(request, withEdgeTtl(new Response(page, response)));
  return forBrowser(new Response(page, response));
}

export default withEvlog(
  async (request) => {
    return render(request);
  },
  axiomConfigured ? { drain: createAxiomDrain() } : {},
);
