#!/usr/bin/env node
// Proof for the global search (Ctrl K), against the REAL local stack: the term goes through the
// public post.search procedure to the local D1. Screenshots go to proof/busca/; open each PNG
// before claiming "done".
//
//   node scripts/prove-busca.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { removeDraft, seedDraft } from "./lib/seed-posts.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (${stack.seeded} post(s) semeados)`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/busca", name: "busca" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits, press, insertText, waitFor } = b;
  const trpc = async (path, input) => {
    const url = `${stack.serverUrl}/trpc/${path}?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: input }))}`;
    const response = await fetch(url);
    return { status: response.status, body: (await response.json())[0] };
  };
  const isOpen = () => evaluate(`!!document.querySelector('dialog[aria-label="Busca global"]')?.open`);
  const hits = () => evaluate(`[...document.querySelectorAll('#search-results [role=option]')].map((x) => x.innerText.split('\\n')[0])`);
  const type = async (value) => {
    await evaluate(`(() => { const i = document.querySelector('dialog[aria-label="Busca global"] input'); i.focus(); })()`);
    await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "a", code: "KeyA", modifiers: 2, windowsVirtualKeyCode: 65 });
    await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", modifiers: 2, windowsVirtualKeyCode: 65 });
    await insertText(value);
    await sleep(900);
  };
  const ctrlK = async () => {
    for (const type of ["keyDown", "keyUp"]) {
      await b.send("Input.dispatchKeyEvent", { type, key: "k", code: "KeyK", modifiers: 2, windowsVirtualKeyCode: 75 });
    }
    await sleep(400);
  };

  console.log("API real: busca pública");
  const draft = seedDraft();
  const wordle = await trpc("post.search", { term: "wordle" });
  check("a API acha posts pelo assunto", wordle.body.result.data.some((p) => p.slug === "wordle"));
  check("o resultado não traz o corpo inteiro, só um trecho", wordle.body.result.data.every((p) => !("body" in p) && p.excerpt.length <= 160));
  check("rascunho não aparece na busca", !JSON.stringify((await trpc("post.search", { term: "ninguem pode ver" })).body).includes(draft));
  check("termo curto demais é recusado (400)", (await trpc("post.search", { term: "a" })).body.error?.data?.code === "BAD_REQUEST");
  check("termo longo demais é recusado (400)", (await trpc("post.search", { term: "x".repeat(61) })).body.error?.data?.code === "BAD_REQUEST");
  check("curingas são literais: '%%' não casa tudo", (await trpc("post.search", { term: "%%" })).body.result.data.length === 0);

  await viewport(1280, 800, false);
  await go("/posts/wordle", hasText("Wordle"));
  check("a busca começa fechada", !(await isOpen()));
  await ctrlK();
  check("Ctrl K abre a busca", await isOpen());
  check("o campo recebe o foco", await evaluate(`document.activeElement === document.querySelector('dialog[aria-label="Busca global"] input')`));
  await waitFor(`document.querySelectorAll('dialog[aria-label="Busca global"] [role=option]').length > 0`);
  check("sem termo, lista tudo: posts, projetos e labels, sem pedir caracteres", await evaluate(`(() => { const d = document.querySelector('dialog[aria-label="Busca global"]'); const g = [...d.querySelectorAll('[role=group]')].map((x) => x.getAttribute('aria-label')); return ['Posts', 'Projetos', 'Labels'].every((n) => g.includes(n)) && !d.innerText.includes('ao menos 2 caracteres'); })()`));
  check("as abas mostram as contagens reais, não zero", await evaluate(`[...document.querySelectorAll('dialog[aria-label="Busca global"] button[aria-pressed]')].slice(0, 4).every((b) => Number(b.querySelector('span').textContent) > 0)`));
  await shot("1-aberta-vazia");

  console.log("Resultados");
  await type("wordle");
  const found = await hits();
  console.log("  resultados:", found);
  check("lista o post pelo assunto", found.some((h) => h.includes("Wordle")));
  check("o termo vem destacado", await evaluate(`document.querySelectorAll('#search-results mark').length > 0`));
  check("o primeiro resultado já está selecionado", await evaluate(`document.querySelector('#search-results [role=option]').getAttribute('aria-selected') === 'true'`));
  await shot("2-resultados");

  await type("games");
  check("acha por label", (await hits()).length >= 3);
  await type("zzzxqj");
  check("sem resultado mostra a mensagem", (await text()).includes("Nada encontrado para “zzzxqj”"));
  await shot("3-sem-resultados");
  await type("react");
  const many = await hits();
  check("acha por texto do corpo (mais de um post)", many.length >= 2);

  console.log("Teclado");
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
  check("seta para baixo move a seleção", await evaluate(`document.querySelectorAll('#search-results [role=option]')[1].getAttribute('aria-selected') === 'true'`));
  const secondKey = await evaluate(`document.querySelectorAll('#search-results [role=option]')[1].id.replace('search-hit-', '')`);
  // Entry keys are "p-<slug>" for a post and "j-<slug>" for a project.
  const second = `${secondKey.startsWith("p-") ? "/posts/" : "/projetos/"}${secondKey.slice(2)}`;
  await shot("4-selecao-descida");
  await press("Enter", "Enter");
  await sleep(1200);
  check("Enter abre o post selecionado e fecha a busca", (await evaluate(`location.pathname`)) === second && !(await isOpen()));

  console.log("Esc fecha sem mandar para o início");
  await ctrlK();
  check("reabre", await isOpen());
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(700);
  check("Esc fecha a busca", !(await isOpen()));
  check("e o leitor continua no mesmo post", (await evaluate(`location.pathname`)) === second);

  console.log("Erro: servidor fora do ar");
  await ctrlK();
  await b.send("Network.enable");
  await b.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await type("sudoku");
  await sleep(1500);
  check("mostra erro em português, sem detalhe interno", (await text()).includes("Não foi possível buscar agora") && !/Failed to fetch|ECONNREFUSED/.test(await evaluate(`document.querySelector('dialog[aria-label="Busca global"]').innerText`)));
  await shot("5-erro-de-rede");
  await b.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/posts", hasText("Wordle"));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.textContent.includes('Buscar')).click()`);
  await sleep(500);
  check("o botão Buscar do cabeçalho abre a busca", await isOpen());
  await type("snake");
  await type("cobrinha");
  check("acha no celular", (await hits()).length >= 1);
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("6-celular");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.filter((e) => !/Failed to fetch|NetworkError|fetch failed/i.test(e)).length === 0);
} finally {
  b?.close();
  removeDraft();
  await stack.stop();
}
