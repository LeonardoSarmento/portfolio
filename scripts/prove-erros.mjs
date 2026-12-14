#!/usr/bin/env node
// Proof for the status pages (404, failure to load, root failure), against the REAL local stack: the pages are the
// ones the router shows, reached the way a visitor reaches them. The "sem permissão" page is proved in
// prove-rbac.mjs (it needs a second account). Screenshots go to proof/erros/; open each PNG before claiming "done".
//
//   node scripts/prove-erros.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/erros", name: "erros" });
  const { text, go, shot, evaluate, viewport, noHScroll } = b;
  const waitText = async (t, ms = 20_000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if ((await text()).includes(t)) {return true;}
      await sleep(250);
    }
    return false;
  };
  const tone = () => evaluate(`document.querySelector('[data-testid=status-page]')?.dataset.tone ?? ''`);

  console.log("404 geral (desktop)");
  await viewport(1280, 800, false);
  await go("/nao-existe", hasText("Página não encontrada"));
  await sleep(800);
  check("mostra a página 404 em português, com o código", (await text()).includes("Página não encontrada") && (await text()).includes("404"));
  check("a página é de aviso (tom 'warning') e tem o companheiro desenhado", (await tone()) === "warning" && (await evaluate(`!!document.querySelector('[data-testid=status-page] canvas')`)));
  check("a moldura do site continua (barra lateral e barra do topo)", (await text()).includes("Portfólio · inbox"));
  const page404 = await text();
  check("oferece caixa de entrada, voltar e buscar", ["Caixa de entrada", "Voltar", "Buscar"].every((t) => page404.includes(t)));
  await shot("1-404-desktop");
  await evaluate(`[...document.querySelectorAll('[data-testid=status-page] button')].find((x) => x.textContent.includes('Buscar')).click()`);
  await sleep(800);
  check("'Buscar' abre a busca", await evaluate(`!!document.querySelector('[role=dialog], dialog[open]') || !!document.querySelector('input[placeholder*="Buscar"]:not([readonly])')`));
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await go("/nao-existe", hasText("Página não encontrada"));
  await evaluate(`[...document.querySelectorAll('[data-testid=status-page] a')].find((x) => x.textContent.includes('Caixa de entrada')).click()`);
  await sleep(1200);
  check("'Caixa de entrada' leva para /posts", await evaluate(`location.pathname === '/posts'`));

  console.log("404 de projeto e de post (a lista fica ao lado)");
  await go("/projetos/nao-existe", hasText("Projeto não encontrado"));
  check("projeto inexistente: 'Projeto não encontrado' com o código 404", (await text()).includes("Projeto não encontrado") && (await text()).includes("404"));
  await shot("2-404-projeto");
  await go("/posts/nao-existe", hasText("Post não encontrado"));
  check("post inexistente: 'Post não encontrado' com a lista ao lado", (await text()).includes("Post não encontrado") && (await text()).includes("Wordle"));

  console.log("404 no celular");
  await viewport(390, 844, true);
  await go("/nao-existe", hasText("Página não encontrada"));
  await sleep(600);
  check("sem rolagem horizontal a 390 px", await noHScroll());
  await shot("3-404-celular");

  console.log("Falha ao carregar (rede desligada, sem resposta falsa)");
  await viewport(1280, 800, false);
  await go("/posts/wordle", hasText("Wordle"));
  await b.send("Network.enable");
  await b.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await evaluate(`document.querySelector('a[href="/posts/sudoku"]').click()`);
  check("mostra 'Não foi possível carregar'", await waitText("Não foi possível carregar"));
  await sleep(600);
  check("a página é de erro (tom 'danger'), diz que não há conexão e não vaza detalhes", (await tone()) === "danger" && (await text()).includes("Sem conexão com o servidor") && !/Failed to fetch|TRPCClientError|\.(ts|tsx):\d+/.test(await text()));
  const pageErro = await text();
  check("oferece tentar de novo, voltar e início", ["Tentar de novo", "Voltar", "Início"].every((t) => pageErro.includes(t)));
  await shot("4-falha-ao-carregar");
  await b.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.textContent.includes('Tentar de novo')).click()`);
  check("com a rede de volta, 'Tentar de novo' recupera a página", await waitText("Sudoku"));

  console.log("Falha na raiz: o documento mantém o tema");
  await go("/posts?__erro=raiz", hasText("Não foi possível carregar"));
  await sleep(800);
  check("a página de erro aparece sozinha (sem a moldura do site)", (await text()).includes("Não foi possível carregar") && !(await text()).includes("Portfólio · inbox"));
  check("e dentro do documento estilizado: tema escuro e fonte do site", await evaluate(`document.documentElement.classList.contains('dark') && (() => { const [r, g, bl] = getComputedStyle(document.body).backgroundColor.match(/\\d+/g).map(Number); return r + g + bl < 150; })()`));
  await shot("5-falha-na-raiz");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(String(message.text ?? message))));
} finally {
  b?.close();
  await stack.stop();
}

