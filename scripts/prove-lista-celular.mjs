#!/usr/bin/env node
// Proof for boards 41-44 (phone list: swipe to act, undo, pull to refresh, offline) against the
// REAL local stack, driven by real touch input. Captures go to proof/lista-celular/; open each PNG.
//
//   node scripts/prove-lista-celular.mjs     (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/lista-celular", name: "lista-celular" });
  const { go, shot, evaluate, viewport, noHScroll, send } = b;
  const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const drag = async (x0, y0, x1, y1, steps = 8) => {
    await touch("touchStart", x0, y0);
    for (let i = 1; i <= steps; i++) {
      await touch("touchMove", x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
      await sleep(16);
    }
    return () => touch("touchEnd");
  };
  const rowBox = () => evaluate(`(() => { const a = document.querySelector('[class~="md:hidden"] a[href^="/posts/"]'); const r = a.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, slug: a.getAttribute('href') }; })()`);
  const count = () => evaluate(`document.querySelectorAll('section[aria-label="Lista de posts"] [class~="md:hidden"] a[href^="/posts/"]').length`);

  await viewport(390, 844, true);
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(900);
  const before = await count();
  const row = await rowBox();

  console.log("41 · deslizar para agir");
  const end = await drag(row.x + 340, row.y + row.h / 2, row.x + 60, row.y + row.h / 2);
  await end();
  await sleep(500);
  check("o gesto abre Favoritar e Arquivar", await evaluate(`[...document.querySelectorAll('button')].some((x) => x.innerText.trim() === 'Arquivar' && x.getBoundingClientRect().width === 88)`));
  check("o gesto não abriu o post", (await evaluate(`location.pathname`)) === "/posts");
  await shot("41-deslizar");

  console.log("42 · arquivar com desfazer");
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Arquivar' && x.getBoundingClientRect().width === 88).click()`);
  await sleep(500);
  check("o post sai da lista", (await count()) === before - 1);
  check("aparece “Post arquivado” com Desfazer", await evaluate(`document.body.innerText.includes('Post arquivado') && document.body.innerText.includes('Desfazer')`));
  await shot("42-arquivado-desfazer");
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Desfazer').click()`);
  await sleep(400);
  check("Desfazer devolve o post", (await count()) === before);

  console.log("43 · puxar para atualizar");
  const requests = () => evaluate(`window.__fetches.length`);
  await evaluate(`window.__fetches = []; const f = window.fetch; window.fetch = (...a) => { window.__fetches.push(String(a[0]?.url ?? a[0])); return f(...a); };`);
  const requestsBefore = await requests();
  const end2 = await drag(200, 330, 200, 560);
  await sleep(250);
  await shot("43a-puxando");
  await end2();
  await sleep(250);
  check("mostra “Atualizando…”", await evaluate(`document.body.innerText.includes('Atualizando')`));
  await shot("43-atualizando");
  await sleep(1500);
  check("puxar busca a lista de novo no servidor", (await requests()) > requestsBefore);
  check("a faixa some depois", !(await evaluate(`document.body.innerText.includes('Atualizando')`)));

  console.log("lista e leitura compartilham o estado");
  await go("/posts/wordle", hasText("Wordle"));
  await sleep(600);
  await evaluate(`[...document.querySelectorAll('footer button')].find((x) => x.getAttribute('aria-label') === 'Arquivar').click()`);
  await sleep(800);
  check("arquivar na leitura volta à lista sem o post", (await evaluate(`location.pathname`)) === "/posts" && !(await evaluate(`!!document.querySelector('section[aria-label="Lista de posts"] [class~="md:hidden"] a[href="/posts/wordle"]')`)));
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(600);

  console.log("44 · sem conexão");
  await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await sleep(600);
  check("o banner de sem conexão aparece", await evaluate(`document.body.innerText.includes('Sem conexão. Mostrando o que está salvo')`));
  check("a busca fica indisponível", await evaluate(`document.body.innerText.includes('Busca indisponível sem conexão')`));
  await shot("44-sem-conexao");
  check("sem rolagem horizontal", await noHScroll());
  await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await sleep(500);
  check("o banner some ao voltar", !(await evaluate(`document.body.innerText.includes('Sem conexão. Mostrando')`)));
} finally {
  b?.close();
  await stack.stop?.();
}
