// Offline reading (board 44). Plain JS, served as-is from /sw.js.
//
// What it keeps, and only this:
//   - public pages (navigations) and the build's own files under /assets/;
//   - the PUBLIC post queries of the API (post.list, post.bySlug...): never anything for the author
//     (post.admin*), messages, auth or any write.
// Strategy: network first, the cache only answers when the network fails, so a post that changed is
// never hidden behind an old copy while the person is online. Opened posts are therefore the ones
// that stay readable offline ("Salvos para ler offline").

const VERSION = "v1";
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const DATA = `data-${VERSION}`;
const KEEP = new Set([PAGES, ASSETS, DATA]);

// Pages that belong to the author or to a session: never stored.
// An optional language prefix (/en, /zh: keep in step with LOCALE_INFO in src/i18n/config.ts) may come first.
const PRIVATE = /^\/(?:(?:en|zh)\/)?(login|mensagens|rascunhos|dashboard|escrever)(\/|$)/;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (!KEEP.has(key)) {await caches.delete(key);}
      }
      await self.clients.claim();
    })(),
  );
});

/** True for a batched tRPC call made only of public post queries. */
function isPublicPostQuery(url) {
  const at = url.pathname.indexOf("/trpc/");
  if (at < 0) {return false;}
  const names = decodeURIComponent(url.pathname.slice(at + 6)).split(",");
  return names.length > 0 && names.every((n) => n.startsWith("post.") && !n.startsWith("post.admin"));
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) {await cache.put(request, response.clone());}
    return response;
  } catch (error) {
    const hit = await cache.match(request);
    if (hit) {return hit;}
    throw error;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) {return hit;}
  const response = await fetch(request);
  if (response.ok) {await cache.put(request, response.clone());}
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {return;}
  const url = new URL(request.url);

  if (isPublicPostQuery(url)) {
    event.respondWith(networkFirst(request, DATA));
    return;
  }
  if (url.origin !== self.location.origin) {return;}

  if (request.mode === "navigate") {
    if (PRIVATE.test(url.pathname)) {return;}
    event.respondWith(networkFirst(request, PAGES));
    return;
  }
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request, ASSETS));
  }
});
