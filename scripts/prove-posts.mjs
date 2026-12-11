#!/usr/bin/env node
// Proof for reading posts (docs: Padrões → Git e entrega → Como provar), against the REAL local
// stack: `alchemy dev` runs the server Worker and the web, the posts live in the local D1.
// Nothing is mocked. Screenshots go to proof/posts/; open each PNG before claiming "done".
//
//   node scripts/prove-posts.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { removeDraft, seedDraft } from "./lib/seed-posts.mjs";
import { startStack } from "./lib/stack.mjs";

const BACK = `() => !!document.querySelector('a[aria-label="Voltar para a caixa de entrada"]')`;
const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (${stack.seeded} post(s) semeados)`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/posts", name: "posts" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits } = b;
  const mainHidden = () => evaluate(`document.querySelector('main').offsetParent === null`);
  const listVisible = () => evaluate(`!!document.querySelector('ul')?.offsetParent`);
  const trpc = async (path, input) => {
    const url = `${stack.serverUrl}/trpc/${path}?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: input }))}`;
    const response = await fetch(url);
    return { status: response.status, body: (await response.json())[0] };
  };

  console.log("API real: lista pública e rascunho");
  const draft = seedDraft();
  const list = await trpc("post.list", { limit: 50 });
  const items = list.body.result.data.items;
  check("a API devolve os posts publicados (os 12 semeados, no mínimo)", items.length >= 12);
  check("a lista não traz o corpo (só o trecho)", items.every((p) => !("body" in p) && p.excerpt.length <= 200));
  check("o rascunho semeado não está na lista", !items.some((p) => p.slug === draft));
  const hidden = await trpc("post.bySlug", { slug: draft });
  check("o rascunho responde NOT_FOUND pelo slug", hidden.body.error?.data?.code === "NOT_FOUND");
  check("o corpo do rascunho não vaza na resposta", !JSON.stringify(hidden.body).includes("ninguem pode ver"));
  const page1 = await trpc("post.list", { limit: 5 });
  check("a paginação devolve cursor", page1.body.result.data.nextCursor !== null);
  const tooMany = await trpc("post.list", { limit: 51 });
  check("o teto de 50 por página vale no servidor", tooMany.body.error?.data?.code === "BAD_REQUEST");
  const write = await fetch(`${stack.serverUrl}/trpc/post.create`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: stack.webUrl },
    body: JSON.stringify({ slug: "invasor", subject: "x", body: "x", labels: [] }),
  });
  check("escrever sem sessão é recusado (401)", write.status === 401);

  console.log("SSR: o HTML já chega com os posts");
  const html = await (await fetch(`${stack.webUrl}/`)).text();
  check("o HTML do servidor contém títulos de posts", html.includes("Wordle") && html.includes("TanStack"));
  check("o HTML não contém o rascunho", !html.includes("Segredo de rascunho"));

  // ---- phone ----
  await viewport(390, 844, true);
  console.log("Celular: lista");
  await go("/posts", hasText("Por que escolhi"));
  check("mostra a lista de posts", (await text()).includes("Wordle"));
  check("a leitura não aparece junto da lista", await mainHidden());
  // Board 07: the phone list has the tabs Todos / Não lidas / Favoritos; labels live in the filter sheet.
  check("a lista do celular tem as abas Todos, Não lidas e Favoritos", await evaluate(`["Todos","Não lidas","Favoritos"].every((t) => [...document.querySelectorAll('[role=tab]')].some((x) => x.offsetParent && x.textContent.includes(t)))`));
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("1-lista-celular");

  console.log("Celular: filtro por label (folha Filtrar e ordenar)");
  const sheetButton = (start) => `[...document.querySelectorAll('dialog[open] button')].find((x) => x.textContent.trim().startsWith('${start}'))`;
  // Labels are a multicheck now: each one is a <label> wrapping a checkbox (the label's text is the name and count).
  const sheetLabel = (start) => `[...document.querySelectorAll('dialog[open] label')].find((x) => x.textContent.trim().startsWith('${start}'))`;
  await evaluate(`document.querySelector('button[aria-label="Filtrar e ordenar"]').click()`);
  await sleep(600);
  check("a folha lista as labels", await evaluate(`!!(${sheetLabel("games")})`));
  await evaluate(`${sheetLabel("games")}.click()`);
  await sleep(800);
  check("URL com labels=games", (await evaluate(`location.search`)).includes("labels=games"));
  await evaluate(`${sheetButton("Ver ")}.click()`);
  await sleep(500);
  check("só posts de games", !(await text()).includes("Por que escolhi") && (await text()).includes("Wordle"));
  await shot("2-filtro-games-celular");

  console.log("Celular: label ativa");
  await go("/posts?label=games", hasText("Wordle"));
  check(
    "a label ativa (games) aparece na lista, com como limpar",
    await evaluate(`(() => {
      const on = [...document.querySelectorAll('section[aria-label="Lista de posts"] [role=tablist] a')].filter((a) => a.offsetParent).map((a) => a.textContent.trim());
      return on.length === 1 && on[0] === 'games';
    })()`),
  );
  await shot("2b-chip-ativo");

  console.log("Celular: leitura (corpo vem da API)");
  await go("/posts/wordle", BACK);
  const reading = await text();
  check("só a leitura aparece, com voltar", (await evaluate(BACK + '()')) && !reading.includes("Por que escolhi"));
  check("o corpo do post foi renderizado", reading.length > 1500);
  check("lista oculta", !(await listVisible()));
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("3-leitura-celular");

  console.log("Celular: post longo com código");
  await go("/posts/configurando-i18n", BACK);
  check("sem rolagem horizontal no post longo", await noHScroll());
  check("nenhum texto do post cortado à direita", await textFits());
  await shot("4-post-longo-celular");

  console.log("Realce de sintaxe (@tanstack/highlight) e texto");
  await go("/posts/wordle", BACK);
  await evaluate(`document.querySelector('main pre.tm-code').scrollIntoView({ block: 'center' })`);
  await sleep(400);
  await shot("0-codigo-realcado");
  check("há blocos de código realçados em tokens", (await evaluate(`document.querySelectorAll('main pre.tm-code span[class]').length`)) > 20);
  check("o código tem cores diferentes por tipo de token", (await evaluate(`new Set([...document.querySelectorAll('main pre.tm-code span[class]')].map((e) => getComputedStyle(e).color)).size`)) >= 3);
  check("um '&' do texto aparece como '&', não como '&amp;'", (await text()).includes("isGameOver & isGameWon") && !(await text()).includes("&amp;"));

  console.log("Comentário HTML num post não aparece como texto");
  await go("/posts/configurando-i18n", BACK);
  const i18n = await text();
  check("o trecho comentado do post de i18n fica escondido", !i18n.includes("<!--") && !i18n.includes("Carregamento Assíncrono de Traduções"));
  check("o resto do post continua lá", i18n.includes("Configurando o Ambiente"));

  console.log("Celular estreito (320 px)");
  await viewport(320, 640, true);
  await go("/posts/configurando-i18n", BACK);
  check("sem rolagem horizontal a 320 px", await noHScroll());
  check("nenhum texto cortado a 320 px", await textFits());
  await shot("4b-post-320px");
  await viewport(390, 844, true);

  console.log("Celular: 404 e rascunho");
  for (const bad of ["Wordle", "a_b", "x".repeat(81)]) {
    const status = (await fetch(`${stack.webUrl}/posts/${bad}`)).status;
    check(`slug malformado (${bad.slice(0, 8)}) responde 404, não 500`, status === 404);
  }
  await go("/posts/Wordle", hasText("Post não encontrado"));
  check("slug malformado mostra o 404 em português", (await text()).includes("Post não encontrado"));
  await go("/posts/nao-existe", hasText("Post não encontrado"));
  check("404 em português com caminho de volta", (await text()).includes("Caixa de entrada"));
  await shot("5-nao-encontrado-celular");
  await go(`/posts/${draft}`, hasText("Post não encontrado"));
  check("o rascunho abre como 404, sem revelar o conteúdo", !(await text()).includes("ninguem pode ver"));

  // ---- desktop ----
  await viewport(1280, 800, false);
  console.log("Desktop: três colunas e atalhos");
  await go("/posts/wordle", hasText("Wordle"));
  check("lista e leitura juntas", (await listVisible()) && !(await mainHidden()));
  check("sem link de voltar visível", !(await evaluate(`[...document.querySelectorAll('a[aria-label="Voltar para a caixa de entrada"]')].some((a) => a.offsetParent)`)));
  await shot("6-leitura-desktop");
  await go("/posts/bem-vindo-ao-portfolio", hasText("Bem-vindo"));
  for (const type of ["keyDown", "keyUp"]) {
    await b.send("Input.dispatchKeyEvent", { type, key: "k", code: "KeyK", windowsVirtualKeyCode: 75, text: type === "keyDown" ? "k" : undefined });
  }
  await sleep(1000);
  const afterK = await evaluate(`location.pathname`);
  console.log("  caminho depois do K:", afterK);
  check("K abre o post mais novo da lista", afterK !== "/posts/bem-vindo-ao-portfolio" && afterK.startsWith("/posts/"));

  console.log("Desktop: label sem posts");
  await go("/posts?label=inexistente", hasText("Nenhum e-mail com essa label"));
  check("estado vazio com o botão de limpar o filtro", (await text()).includes("Limpar filtro"));
  await shot("7-vazio-desktop");

  console.log("Desktop: 404 mantém a lista");
  await go("/posts/nao-existe", hasText("Post não encontrado"));
  check("404 com a lista ao lado", (await text()).includes("Wordle"));
  await shot("8-nao-encontrado-desktop");

  console.log("Outras páginas: 404 geral em português");
  await go("/nao-existe", hasText("Página não encontrada"));
  check("404 geral", (await text()).includes("Página não encontrada"));

  console.log("Servidor inalcançável (rede do navegador desligada, sem resposta falsa)");
  await go("/posts/wordle", hasText("Wordle"));
  await b.send("Network.enable");
  await b.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await evaluate(`document.querySelector('a[href="/posts/sudoku"]').click()`);
  const waitText = async (t, ms = 15_000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if ((await text()).includes(t)) {return true;}
      await sleep(250);
    }
    return false;
  };
  check("a navegação falha mostra o estado de erro", await waitText("Não foi possível carregar"));
  const down = await text();
  check("com botão para tentar de novo", down.includes("Tentar de novo"));
  check("sem vazar detalhes internos", !/ECONNREFUSED|Failed to fetch|fetch failed|\.(ts|js):\d+/.test(down));
  check("o aviso é em português e sem o texto cru do navegador", down.includes("Sem conexão com o servidor"));
  await sleep(800); // let the toast finish sliding in
  await shot("9-servidor-inalcancavel");
  await b.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.textContent.includes('Tentar de novo')).click()`);
  check("com a rede de volta, 'Tentar de novo' recupera a página", await waitText("Sudoku"));
  await sleep(5500); // let the offline toast time out, so the capture shows only the recovered page
  await shot("10-recuperado");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  console.log("  erros:", b.consoleErrors.slice(0, 4));
  check("sem exceções não tratadas no console", b.consoleErrors.filter((e) => !/Failed to fetch|NetworkError|fetch failed/i.test(e)).length === 0);
} finally {
  b?.close();
  removeDraft();
  await stack.stop();
}
