#!/usr/bin/env node
// Proof for the archive (/arquivo): the time capsule of the blog, against the REAL local stack (`alchemy dev`).
// A visitor opens it from the sidebar (no invented number on the item), sees the line from "Hoje" back to "O começo",
// with every published post exactly once, years and months newest first, the quiet stretches marked, the year
// sticking while its months scroll, and every post opening. What the database holds is read back from the local D1.
// Screenshots go to proof/arquivo/; open each PNG before claiming "done".
//
//   node scripts/prove-arquivo.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);

const published = () => withD1((db) => db.prepare("select slug, subject, published_at from post where status = 'published' order by published_at desc").all());
let b;
try {
  const posts = published();
  check(`há posts publicados para o arquivo mostrar (${posts.length})`, posts.length > 0);

  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/arquivo", name: "arquivo" });
  const { go, shot, evaluate, viewport, waitFor, clickText, text, noHScroll, send } = b;
  // Debug aid: React hides the real error of a recovered render inside `cause`.
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__causes = []; addEventListener('error', (e) => { const c = e.error && e.error.cause; window.__causes.push(String((c && (c.stack || c.message)) || (e.error && e.error.stack) || e.message).slice(0, 2500)); });` });
  await viewport(1280, 800, false);

  console.log("A porta de entrada");
  if (process.env.PROVE_DEBUG) {console.log("   erros de console até aqui:", b?.consoleErrors.length ?? 0);}
  await go("/posts", hasText("Arquivo"));
  if (process.env.PROVE_DEBUG) {console.log("   erros:", b.consoleErrors.length);}
  const side = () => evaluate(`document.querySelector('aside[aria-label="Barra lateral"]').innerText`);
  check("o item Arquivo da barra não traz um número inventado", !/Arquivo\s*\n?\s*24/.test(await side()));
  await evaluate(`[...document.querySelectorAll('aside a')].find((a) => a.innerText.trim().startsWith('Arquivo')).click()`);
  check("clicar em Arquivo leva a /arquivo", await waitFor(`location.pathname === '/arquivo'`));
  if (process.env.PROVE_DEBUG) {console.log("   erros:", b.consoleErrors.length);}

  await waitFor(`!!document.querySelector('[data-testid=timeline]')`);
  if (process.env.PROVE_DEBUG) {console.log("CAUSAS:", await evaluate(`window.__causes`));}
  if (process.env.PROVE_DEBUG) {console.log("   erros:", b.consoleErrors.length);}

  check("o item fica marcado como a página atual", await evaluate(`[...document.querySelectorAll('aside a')].some((a) => a.innerText.trim().startsWith('Arquivo') && a.getAttribute('aria-current') === 'page')`));
  await sleep(500);
  await shot("1-linha-do-tempo");
  await evaluate(`document.querySelector('[data-testid=timeline-map] a[href^="#mes-"]').click()`);
  await sleep(600);
  await shot("1b-mapa-pulou-para-o-mes");
  await evaluate(`document.querySelector('[data-scroll-root]').scrollTo(0, 0)`);

  console.log("A linha do tempo");
  if (process.env.PROVE_DEBUG) {console.log("   erros de console até aqui:", b?.consoleErrors.length ?? 0);}
  const t = await text();
  check("começa em 'Hoje' e termina em 'O começo'", await evaluate(`(() => { const items = [...document.querySelector('[data-testid=timeline]').children]; return items[0].innerText.startsWith('Hoje') && items.at(-1).getAttribute('data-testid') === 'timeline-start'; })()`));
  const listed = await evaluate(`document.querySelectorAll('[data-testid=timeline] li.timeline-item').length`);
  check(`cada post publicado aparece uma vez (${listed} de ${posts.length})`, listed === posts.length);
  check("o mapa tem uma linha por ano, do primeiro post até hoje, e as células com posts levam ao mês", await evaluate(`(() => { const map = document.querySelector('[data-testid=timeline-map]'); const links = [...map.querySelectorAll('a[href^="#mes-"]')]; return map.querySelectorAll('[data-testid=timeline-map-year]').length >= document.querySelectorAll('[data-testid=archive-year]').length && links.length === document.querySelectorAll('[data-testid=archive-month]').length && links.every((a) => !!document.getElementById(a.getAttribute('href').slice(1))); })()`));
  check("os anos vão do mais novo ao mais antigo", await evaluate(`(() => { const y = [...document.querySelectorAll('[data-testid=archive-year] h2')].map((h) => Number(h.innerText)); return y.length > 0 && y.every((v, i) => i === 0 || y[i - 1] > v); })()`));
  check("os meses também", await evaluate(`(() => { const m = [...document.querySelectorAll('[data-testid=archive-month]')].map((e) => e.dataset.month); return m.every((v, i) => i === 0 || m[i - 1] > v); })()`));
  check("cada mês diz quantos posts tem e há quanto tempo", await evaluate(`[...document.querySelectorAll('[data-testid=archive-month] h3')].every((h) => /\\d+ posts? · (este mês|há )/.test(h.innerText))`));
  const quiet = await evaluate(`[...document.querySelectorAll('[data-testid=archive-quiet]')].map((e) => e.innerText)`);
  check(`os períodos sem posts aparecem marcados (${quiet.length})`, quiet.every((q) => /\d+ (mês|meses) sem posts/.test(q)) && (quiet.length > 0 || posts.length < 2));
  const oldest = posts.at(-1);
  check("'O começo' aponta para o post mais antigo", await evaluate(`document.querySelector('[data-testid=timeline-start] a').getAttribute('href').endsWith('/posts/${oldest.slug}')`));
  check("o ano fica preso no topo enquanto os meses rolam", await evaluate(`getComputedStyle(document.querySelector('[data-testid=archive-year] > div')).position === 'sticky'`));

  await evaluate(`document.querySelector('[data-scroll-root]').scrollTo(0, 99999)`);
  await sleep(700);
  await shot("2-o-comeco");
  await evaluate(`document.querySelector('[data-scroll-root]').scrollTo(0, 650)`);
  await sleep(500);
  await shot("3-no-meio");

  console.log("Abrir um post");
  if (process.env.PROVE_DEBUG) {console.log("   erros de console até aqui:", b?.consoleErrors.length ?? 0);}
  await evaluate(`document.querySelector('[data-scroll-root]').scrollTo(0, 0)`);
  await evaluate(`document.querySelector('[data-testid=timeline] li.timeline-item a').click()`);
  check("clicar num post abre a leitura", await waitFor(`location.pathname.startsWith('/posts/') && location.pathname !== '/posts/'`));

  console.log("Da página dos posts");
  if (process.env.PROVE_DEBUG) {console.log("   erros de console até aqui:", b?.consoleErrors.length ?? 0);}
  await go("/posts", hasText("Arquivo"));
  await evaluate(`[...document.querySelectorAll('a')].find((a) => a.innerText.trim() === 'Ver tudo' && a.getAttribute('href') === '/arquivo').click()`);
  check("o 'Ver tudo' da página dos posts leva ao arquivo", await waitFor(`location.pathname === '/arquivo'`));

  console.log("Celular");
  if (process.env.PROVE_DEBUG) {console.log("   erros de console até aqui:", b?.consoleErrors.length ?? 0);}
  await viewport(390, 844, true);
  await go("/arquivo", () => !!document.querySelector("[data-testid=timeline]"));
  check("sem rolagem horizontal", await noHScroll());
  await sleep(500);
  await shot("4-celular");

  if (b.consoleErrors.length) {console.log(b.consoleErrors.map((e) => String(e).slice(0, 2500)), b.consoleMessages.filter((m) => /error|warn/i.test(m)).slice(0, 6).map((m) => String(m).slice(0, 900)));}
  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
