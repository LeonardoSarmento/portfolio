#!/usr/bin/env node
// Proof for the Instagram feed on the Contato page, against the REAL local stack (server Worker + web +
// local D1). The Instagram call itself (token, renewal) is covered by the API tests with a fake
// Instagram; here the cache table is seeded and we check what a visitor sees and what the public
// route returns. Needs internet for the sample pictures (picsum.photos).
// Screenshots go to proof/instagram/; open each PNG before claiming "done".
//
//   node scripts/prove-instagram.mjs
import { check, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
// The migration is applied by the dev stack just after "ready": wait for the table instead of racing it.
for (let i = 0; i < 120; i += 1) {
  if (withD1((db) => db.prepare("select 1 from sqlite_master where name = 'instagram_post'").get())) {break;}
  await new Promise((r) => setTimeout(r, 1000));
}
withD1((db) => db.exec("delete from instagram_post; delete from instagram_token"));

const feedOnPage = `(() => {
  const s = document.querySelector('[data-testid="instagram-feed"]');
  return s ? [...s.querySelectorAll('a[href*="instagram.com/p/"]')].map((a) => ({ href: a.href, target: a.target, rel: a.rel, loaded: !!a.querySelector('img')?.complete && a.querySelector('img').naturalWidth > 0 })) : null;
})()`;

let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/instagram", name: "instagram" });
  const { go, shot, evaluate, viewport, waitFor } = b;
  await viewport(1280, 900, false);
  const contactReady = `() => !!document.querySelector('[data-testid="contact-page"]')`;

  console.log("1. Sem feed (sem token ou cache vazio), a seção não aparece");
  await go("/contato", contactReady);
  await new Promise((r) => setTimeout(r, 1200));
  check("nenhuma seção do Instagram", (await evaluate(feedOnPage)) === null);
  await shot("1-sem-feed");

  console.log("2. Com posts no cache, a grade aparece");
  const now = Date.now();
  withD1((db) => {
    const insert = db.prepare("insert into instagram_post (id, media_type, image_url, permalink, caption, posted_at) values (?, ?, ?, ?, ?, ?)");
    for (let i = 1; i <= 7; i += 1) {
      insert.run(`m${i}`, i === 3 ? "VIDEO" : "IMAGE", `https://picsum.photos/seed/leo${i}/400`, `https://www.instagram.com/p/m${i}/`, `Legenda do post ${i}`, now - i * 86_400_000);
    }
  });
  await go("/contato", contactReady);
  await waitFor(`!!document.querySelector('[data-testid="instagram-feed"]')`);
  await waitFor(`[...document.querySelectorAll('[data-testid="instagram-feed"] img')].every((i) => i.complete && i.naturalWidth > 0)`);
  const tiles = await evaluate(feedOnPage);
  check("mostra 6 posts (limite da grade)", tiles?.length === 6);
  check("todas as imagens carregaram", tiles?.every((t) => t.loaded));
  check("links abrem o post em outra aba, com noopener", tiles?.every((t) => t.target === "_blank" && t.rel.includes("noopener")));
  check("o mais novo vem primeiro", tiles?.[0]?.href.endsWith("/m1/"));
  await shot("2-com-feed");

  console.log("3. A rota pública não expõe token");
  const body = await (await fetch(`${stack.serverUrl}/trpc/instagram.feed`, { headers: { origin: stack.webUrl } })).text();
  check("responde com os posts", body.includes("m1"));
  check("sem campo de token", !/token|access/i.test(body));

  await viewport(390, 844, true);
  await go("/contato", contactReady);
  await waitFor(`!!document.querySelector('[data-testid="instagram-feed"]')`);
  await shot("3-celular");

  check("sem erros no console", b.consoleErrors.length === 0);
} finally {
  await b?.close?.();
  await stack.stop();
}
