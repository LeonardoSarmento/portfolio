#!/usr/bin/env node
// Proof of the REAL Instagram sync: the stack's Worker runs its `scheduled` handler (the cron) with the
// token from apps/server/.env, calls graph.instagram.com, fills the D1 cache, and the Contato page
// draws the real posts. Needs INSTAGRAM_ACCESS_TOKEN in apps/server/.env and internet.
// Screenshots go to proof/instagram-real/; open each PNG before claiming "done".
//
//   node scripts/prove-instagram-real.mjs
import { check, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
for (let i = 0; i < 120; i += 1) {
  if (withD1((db) => db.prepare("select 1 from sqlite_master where name = 'instagram_post'").get())) {break;}
  await new Promise((r) => setTimeout(r, 1000));
}
withD1((db) => db.exec("delete from instagram_post; delete from instagram_token"));

let b;
try {
  console.log("1. O cron roda no Worker, sem plantar nada");
  const response = await fetch(`${stack.serverUrl}/cdn-cgi/handler/scheduled?cron=17+5+*+*+*`);
  check("handler scheduled respondeu", response.ok);
  let posts = [];
  for (let i = 0; i < 40 && posts.length === 0; i += 1) {
    await new Promise((r) => setTimeout(r, 500));
    posts = withD1((db) => db.prepare("select id, media_type, image_url, permalink from instagram_post").all());
  }
  check("o cache foi preenchido com posts reais", posts.length > 0);
  check("permalinks são do Instagram", posts.every((p) => p.permalink.startsWith("https://www.instagram.com/")));
  const row = withD1((db) => db.prepare("select expires_at, synced_at, last_error from instagram_token").get());
  check("sync registrado, sem erro", !!row?.synced_at && !row.last_error);
  check("token renovado e guardado (vale ~60 dias)", row?.expires_at - Date.now() > 50 * 86_400_000);

  console.log("2. A página Contato mostra os posts reais");
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/instagram-real", name: "instagram-real" });
  const { go, shot, evaluate, viewport, waitFor } = b;
  await viewport(1280, 1100, false);
  await go("/contato", `() => !!document.querySelector('[data-testid="contact-page"]')`);
  await waitFor(`!!document.querySelector('[data-testid="instagram-feed"]')`);
  await waitFor(`[...document.querySelectorAll('[data-testid="instagram-feed"] img')].every((i) => i.complete && i.naturalWidth > 0)`, 30_000);
  const tiles = await evaluate(`document.querySelectorAll('[data-testid="instagram-feed"] img').length`);
  check("6 fotos carregadas da CDN do Instagram", tiles === 6);
  await evaluate(`document.querySelector('[data-testid="instagram-feed"]').scrollIntoView({ block: 'center' })`);
  await shot("1-feed-real");
  check("sem erros no console", b.consoleErrors.length === 0);
} finally {
  await b?.close?.();
  await stack.stop();
}
