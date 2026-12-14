#!/usr/bin/env node
// Proof for the list filters (several labels as a multicheck, and the period De/Até) against the REAL
// local stack. The expected result of each filter is computed from the API's own list, not hard-coded.
// Captures go to proof/filtros/; open each PNG before claiming "done".
//
//   node scripts/prove-filtros.mjs          (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  // The API's list, with the same day the screen uses (São Paulo).
  const input = encodeURIComponent(JSON.stringify({ limit: 50 }));
  const api = await (await fetch(`${stack.serverUrl}/trpc/post.list?input=${input}`)).json();
  const posts = api.result.data.items.map((p) => ({
    slug: p.slug,
    labels: p.labels,
    day: new Date(p.publishedAt).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }),
  }));
  const counts = new Map();
  for (const p of posts) for (const l of p.labels) counts.set(l, (counts.get(l) ?? 0) + 1);
  // Two labels that share at least one post, and are not the same set (so AND differs from each alone).
  let pair = null;
  for (const p of posts) {
    for (const a of p.labels) for (const c of p.labels) {
      if (a < c && !pair) {
        const both = posts.filter((x) => x.labels.includes(a) && x.labels.includes(c));
        if (both.length > 0 && both.length < Math.max(counts.get(a), counts.get(c))) pair = [a, c];
      }
    }
  }
  const days = [...new Set(posts.map((p) => p.day))].sort();
  console.log(`  ${posts.length} posts, dias ${days[0]}..${days.at(-1)}, par de labels: ${pair?.join(" + ")}`);
  check("há dados para provar (um par de labels em comum e mais de um dia)", Boolean(pair) && days.length > 1);

  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/filtros", name: "filtros" });
  const { go, shot, evaluate, viewport, noHScroll, text, waitFor } = b;
  const listed = () =>
    evaluate(`[...document.querySelectorAll('section[aria-label="Lista de posts"] a[href^="/posts/"]')].filter((a) => a.offsetParent).map((a) => a.getAttribute('href').replace('/posts/', '').split('?')[0]).sort()`);
  const same = (a, c) => JSON.stringify([...a].sort()) === JSON.stringify([...c].sort());

  await viewport(1360, 900, false);
  console.log("Desktop: várias labels (AND)");
  const [la, lc] = pair;
  const expectOne = posts.filter((p) => p.labels.includes(la)).map((p) => p.slug);
  const expectBoth = posts.filter((p) => p.labels.includes(la) && p.labels.includes(lc)).map((p) => p.slug);
  await go(`/posts?labels=${la}`, hasText("Caixa de entrada"));
  await sleep(500);
  check(`labels=${la} lista só os posts dessa label`, same(await listed(), expectOne));
  await go(`/posts?labels=${la},${lc}`, hasText("Caixa de entrada"));
  await sleep(500);
  check(`labels=${la},${lc} lista só os posts que têm as duas (AND), menos que uma sozinha`, same(await listed(), expectBoth) && expectBoth.length < expectOne.length);
  await shot("1-duas-labels-desktop");

  console.log("Desktop: os chips alternam a label na seleção");
  await go("/posts", hasText("Caixa de entrada"));
  const chip = (l) => `[...document.querySelectorAll('section[aria-label="Lista de posts"] a')].find((a) => a.offsetParent && a.textContent.trim() === ${JSON.stringify(l)})`;
  await evaluate(`${chip(la)}.click()`);
  await sleep(700);
  await evaluate(`${chip(lc)}.click()`);
  await sleep(700);
  const url = decodeURIComponent(await evaluate(`location.search`));
  check("clicar em dois chips deixa as duas labels na URL", url.includes(`labels=${la},${lc}`) || url.includes(`labels=${lc},${la}`));
  check("a lista mostra só quem tem as duas", same(await listed(), expectBoth));
  await evaluate(`${chip(la)}.click()`);
  await sleep(700);
  check("clicar de novo no chip tira a label da seleção", same(await listed(), posts.filter((p) => p.labels.includes(lc)).map((p) => p.slug)));
  await go(`/posts?label=${la}`, hasText("Caixa de entrada"));
  await sleep(500);
  check("o link antigo ?label= ainda filtra", same(await listed(), expectOne));

  console.log("Período (De / Até)");
  const from = days[Math.floor(days.length / 2)];
  const to = days.at(-1);
  const inRange = (p) => p.day >= from && p.day <= to;
  await go(`/posts?de=${from}&ate=${to}`, hasText("Caixa de entrada"));
  await sleep(500);
  check(`de=${from}&ate=${to} lista só os posts do período (pontas incluídas)`, same(await listed(), posts.filter(inRange).map((p) => p.slug)));
  check("o botão Período descreve o período em palavras (não são mais dois campos)", await evaluate(`(() => { const b = document.querySelector('button[aria-label^="Período"]'); return !!b && /–/.test(b.innerText) && !document.querySelector('input[aria-label="De"]'); })()`));
  console.log("Período: o popover, com atalhos e calendário");
  await evaluate(`document.querySelector('button[aria-label^="Período"]').click()`);
  check("o popover abre com atalhos, calendário de intervalo e “Limpar período”", await waitFor(`!!document.querySelector('[aria-label="Atalhos de período"]') && document.querySelectorAll('[role=grid], table').length >= 1 && [...document.querySelectorAll('button')].some((x) => x.innerText.trim() === 'Limpar período')`));
  await shot("2b-periodo-popover");
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Limpar período').click()`);
  check("Limpar período tira de e ate da URL e lista tudo", await waitFor(`!location.search.includes('de=') && !location.search.includes('ate=')`) && same(await listed(), posts.map((p) => p.slug)));
  await shot("2-periodo-desktop");
  await go(`/posts?de=${to}&ate=${to}`, hasText("Caixa de entrada"));
  await sleep(500);
  check("um dia só (de = até) lista os posts daquele dia", same(await listed(), posts.filter((p) => p.day === to).map((p) => p.slug)));
  await go(`/posts?de=${to}&ate=${days[0]}`, hasText("Caixa de entrada"));
  await sleep(500);
  check("de depois de até avisa e não lista nada", (await listed()).length === 0 && (await evaluate(`!!document.querySelector('[role=alert]')`)));
  await shot("3-periodo-invertido");
  await go(`/posts?de=2026-02-30&ate=abc`, hasText("Caixa de entrada"));
  await sleep(500);
  check("datas inválidas são ignoradas (lista completa)", same(await listed(), posts.map((p) => p.slug)));
  await go(`/posts?labels=${la}&de=${from}&ate=${to}`, hasText("Caixa de entrada"));
  await sleep(500);
  check("labels e período juntos", same(await listed(), posts.filter((p) => p.labels.includes(la) && inRange(p)).map((p) => p.slug)));

  console.log("Celular: folha com multicheck e período");
  await viewport(390, 844, true);
  await go("/posts", hasText("Caixa de entrada"));
  const sheet = (q) => `[...document.querySelectorAll('dialog[open] label')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(q)}))`;
  await evaluate(`document.querySelector('button[aria-label="Filtrar e ordenar"]').click()`);
  await sleep(700);
  check("a folha tem as labels como caixas de seleção", await evaluate(`document.querySelectorAll('dialog[open] input[type=checkbox], dialog[open] [role=checkbox]').length >= 2`));
  check("a folha explica que a seleção pede todas as labels", (await text()).includes("todas as labels"));
  check("a folha tem o botão Período", await evaluate(`!!document.querySelector('dialog[open] button[aria-label^="Período"]')`));
  await evaluate(`${sheet(la)}.click()`);
  await sleep(500);
  await evaluate(`${sheet(lc)}.click()`);
  await sleep(700);
  const murl = decodeURIComponent(await evaluate(`location.search`));
  check("marcar duas labels coloca as duas na URL", murl.includes(`${la}`) && murl.includes(`${lc}`));
  await shot("4-folha-duas-labels-celular");
  check("o botão mostra quantos posts", (await text()).includes(`Ver ${expectBoth.length} ${expectBoth.length === 1 ? "post" : "posts"}`));
  check("sem rolagem horizontal na folha", await noHScroll());
  await evaluate(`[...document.querySelectorAll('dialog[open] button')].find((x) => x.textContent.trim() === 'Limpar').click()`);
  await sleep(800);
  check("Limpar tira as labels da URL", !(await evaluate(`location.search`)).includes("labels"));
  await evaluate(`[...document.querySelectorAll('dialog[open] button')].find((x) => x.textContent.trim().startsWith('Ver ')).click()`);
  await sleep(500);

  console.log("Celular: indicador de filtros ativos");
  await go(`/posts?labels=${la},${lc}&de=${from}`, hasText("Caixa de entrada"));
  await sleep(500);
  await shot("5-filtros-ativos-celular");
  check("sem rolagem horizontal na lista filtrada", await noHScroll());
  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((m) => /hydrat|did not match|invalid|empty string was passed/i.test(m)));
  check("sem exceções não tratadas no console", b.consoleErrors.filter((e) => !/Receiving end does not exist/.test(e)).length === 0);
} finally {
  await b?.close?.();
  await stack.stop();
}
