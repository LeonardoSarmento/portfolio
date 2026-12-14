import { createMiddleware } from "@tanstack/react-start";

import { isPrivatePath } from "@/lib/private-paths";

/**
 * The author's screens and the sign-in are personal: no browser or CDN may keep a copy. `private` alone would still let the
 * browser keep one after sign-out, so it is `no-store` (the TanStack Start production checklist, cache isolation).
 */
export const privateCache = createMiddleware().server(async ({ next, request }) => {
  const result = await next();
  if (isPrivatePath(new URL(request.url).pathname)) {
    try {
      result.response.headers.set("Cache-Control", "no-store");
    } catch {
      // A response with fixed headers (a redirect, a proxied body) keeps them; the page itself is not cached by the router.
    }
  }
  return result;
});
