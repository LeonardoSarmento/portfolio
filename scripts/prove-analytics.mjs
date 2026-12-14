#!/usr/bin/env node
// Proof for the site's analytics (ADR 0040), against the REAL local stack (`alchemy dev`).
// A visitor (no account) reads a post to the end, opens a project and the résumé, follows a link out and
// downloads the PDF: what the server stored is read back from the local D1. Then the author signs in,
// opens the same post (his own visit must NOT count) and reads the numbers on /analytics (screenshots).
// This run's rows, post and account are removed at the end.
//
//   node scripts/prove-analytics.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { readdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();

const SLUG = "prova-analytics";
const SUBJECT = "Prova de analytics";
const project = readdirSync("apps/web/src/content/projects").find((f) => f.endsWith(".md")).replace(/\.md$/, "");
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);

const startedAt = Date.now();
const events = () => withD1((db) => db.prepare("select * from analytics_event where created_at >= ? order by created_at").all(startedAt));
const of = (type, target) => events().filter((e) => e.type === type && (target === undefined || e.target === target));
const anonymousOverview = () => fetch(`${stack.serverUrl}/trpc/analytics.overview?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: { days: 30 } }))}`);

const body = Array.from({ length: 60 }, (_, i) => `Parágrafo ${i + 1}. Texto longo o bastante para que a página precise de rolagem e a leitura tenha profundidade a medir.`).join("\n\n");

let author;
let visitor;
let admin;
try {
  withD1((db) =>
    db.prepare("insert into post (id, slug, subject, body, labels, status, published_at) values (?, ?, ?, ?, '[]', 'published', ?)")
      .run(crypto.randomUUID(), SLUG, SUBJECT, body, Date.now()),
  );
  author = await bootstrapAuthor(stack);

  console.log("Visitante lê o post até o fim");
  visitor = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/analytics", name: "analytics-visitante" });
  await visitor.viewport(1280, 800, false);
  await visitor.go(`/posts/${SLUG}`, hasText(SUBJECT));
  await sleep(1500);
  check("D1: a abertura do post virou uma visualização", of("view", SLUG).length === 1);
  check("D1: é um post, em computador, de origem 'direto'", of("view", SLUG)[0]?.target_kind === "post" && of("view", SLUG)[0]?.device === "desktop" && of("view", SLUG)[0]?.detail === "direto");
  check("D1: o visitante é um hash, não o endereço", /^[0-9a-f]{64}$/.test(of("view", SLUG)[0]?.visitor ?? ""));
  await visitor.evaluate(`(() => { const m = document.querySelector('main[data-scroll-root]'); m.scrollTo(0, m.scrollHeight * 0.4); })()`);
  await sleep(600);
  await visitor.evaluate(`(() => { const m = document.querySelector('main[data-scroll-root]'); m.scrollTo(0, m.scrollHeight); })()`);
  await sleep(4000); // tempo na página: só conta a partir de 3 s
  check("D1: leu 25%, 50%, 75% e 100%, cada marco uma vez", JSON.stringify(of("read", SLUG).map((e) => e.value).sort((x, y) => x - y)) === "[25,50,75,100]");

  console.log("Navegação dentro do app e saída para outra página");
  await visitor.evaluate(`document.querySelector('a[href="/projetos"]')?.click()`);
  check("a lista de projetos abre", await visitor.waitFor(`location.pathname === '/projetos'`));
  await sleep(800);
  check("D1: o tempo no post foi gravado (≥ 3 s)", of("time", SLUG).length === 1 && of("time", SLUG)[0].value >= 3);
  check("D1: o passo post → lista de projetos foi gravado (de onde, para onde)", of("nav", SLUG).some((e) => e.detail === "page:/projetos"));
  check("D1: a tela de projetos virou uma visualização de página, sem origem (navegação interna)", of("view", "/projetos").length === 1 && of("view", "/projetos")[0].detail === null);

  await visitor.go(`/projetos/${project}`, hasText("Ficha do projeto"));
  await sleep(800);
  check("D1: o projeto foi contado como projeto", of("view", project)[0]?.target_kind === "project");
  const out = await visitor.evaluate(`(() => { const a = document.querySelector('a[href^="http"][target="_blank"]'); if (!a) { return null; } a.addEventListener('click', (e) => e.preventDefault()); a.click(); return new URL(a.href).origin; })()`);
  // The event travels in the background (keepalive): ask the database until it is there, up to 5 s.
  for (let i = 0; i < 25 && out && !of("click", project).some((e) => e.detail.startsWith(out)); i += 1) {await sleep(200);}
  check("D1: o clique no link de fora foi gravado (sem query)", out ? of("click", project).some((e) => e.detail.startsWith(out)) : "sem link externo no projeto: pulado");

  await visitor.go("/curriculo", hasText("Baixar"));
  await visitor.waitFor(`!!document.querySelector('[data-testid=resume-download]')`);
  await visitor.evaluate(`(() => { const a = document.querySelector('[data-testid=resume-download]'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); })()`);
  await sleep(600);
  check("D1: o download do currículo virou conversão", of("conversion", "/curriculo").some((e) => e.detail === "download"));

  await visitor.go("/sobre", hasText("Leonardo"));
  await sleep(500);
  await visitor.clickText("Buscar em tudo");
  await sleep(600);
  check("D1: abrir a busca virou uma ação", of("action", "/").some((e) => e.detail === "busca_aberta"));
  await visitor.press("Escape");
  await visitor.go("/login", () => true);
  await sleep(800);
  check("D1: a tela de entrada não é contada", of("view", "/login").length === 0);
  await visitor.go("/rota-que-nao-existe", () => true);
  await sleep(800);
  check("D1: uma página que não existe não é contada", of("view", "/rota-que-nao-existe").length === 0);
  check("D1: o LCP foi medido", of("vital").some((e) => e.detail === "LCP" && e.value > 0));
  check("a origem só está na primeira visualização da sessão", events().filter((e) => e.type === "view" && e.detail !== null).length === 1);
  check("D1: o passo de uma página para outra também vale em carga completa (currículo → início)", of("nav", "/curriculo").some((e) => e.detail === "page:/"));
  check("o servidor recusa o painel a quem não tem sessão (401)", (await anonymousOverview()).status === 401);
  check("sem exceções no console do visitante", visitor.consoleErrors.length === 0);
  visitor.close();
  visitor = undefined;

  console.log("O autor lê o mesmo post: não conta");
  const before = events().length;
  admin = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/analytics", name: "analytics-autor" });
  const { go, shot, evaluate, viewport, fill, waitText, waitFor, clickText, text, noHScroll } = admin;
  await viewport(1280, 800, false);
  await go("/login", hasText("Esqueci a senha"));
  await fill("email", author.email);
  await fill("password", author.password);
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  await waitText("Olá, Autor");
  await go(`/posts/${SLUG}`, hasText(SUBJECT));
  await sleep(1500);
  await go("/sobre", hasText("Leonardo"));
  await sleep(800);
  check("D1: as visitas do autor não gravaram nada", events().length === before);

  if (process.env.PROVE_DEBUG) {console.table(events().map((e) => ({ type: e.type, kind: e.target_kind, target: e.target, detail: e.detail, value: e.value })));}
  console.log("Painel (a página inicial do autor)");
  const viewsInDb = events().filter((e) => e.type === "view").length;
  await go("/dashboard", () => !!document.querySelector("[data-testid=week-chart]"));
  check("o cartão de visitas mostra as visualizações do banco", (await evaluate(`document.querySelector('[data-testid=count-visits]')?.innerText`)) === String(viewsInDb));
  check("o gráfico da semana tem sete dias", await evaluate(`document.querySelector('[data-testid=week-chart]').getAttribute("data-days") === "7" && !!document.querySelector("[data-testid=week-chart] svg")`));
  check("a semana lista o post mais lido pelo título", await evaluate(`document.body.innerText.includes(${JSON.stringify(SUBJECT)})`));
  check("o resumo diz o que espera pelo autor", await evaluate(`/Hoje você tem|Tudo em dia/.test(document.body.innerText)`));
  check("os contadores de rascunhos, publicados e mensagens seguem lá", await evaluate(`['count-drafts','count-published','count-unread'].every((id) => !!document.querySelector('[data-testid='+id+']'))`));
  await shot("9-painel");
  await admin.send("Network.enable");
  await admin.send("Network.setBlockedURLs", { urls: ["*analytics.overview*"] });
  await go("/dashboard", hasText("Olá"));
  check("sem as análises o painel abre mesmo assim, dizendo o que houve", await waitFor(`document.body.innerText.includes('não puderam ser lidos')`, 15000));
  check("e sem o aviso de erro por causa disso", !(await evaluate(`document.body.innerText.includes("Sem conexão com o servidor")`)));
  await shot("10-painel-sem-analises");
  await admin.send("Network.setBlockedURLs", { urls: [] });

  console.log("Painel de analytics");
  await go("/analytics", () => !!document.querySelector("[data-testid=series]"));
  await shot("1-analytics-30-dias");
  const total = (name) => evaluate(`document.querySelector('[data-testid=total-${name}]')?.innerText`);
  const views = events().filter((e) => e.type === "view").length;
  check(`mostra as ${views} visualizações do banco`, (await total("views")) === String(views));
  check("mostra 1 visitante (um só hash)", (await total("visitors")) === "1");
  const sessions = new Set(events().filter((e) => e.type === "view").map((e) => e.session)).size;
  check(`mostra ${sessions} sessão (a mesma aba)`, (await total("sessions")) === String(sessions));
  check("a taxa de saída na 1ª página aparece", /%$/.test(await total("bounce")));
  check("mostra 'Onde a visita começa' com o nome da tela", await evaluate(`/caminhos mais seguidos/i.test(document.body.innerText) && document.body.innerText.includes('Abriram a busca')`));
  check("mostra 1 conversão (o download)", (await total("conversions")) === "1");
  check("a tabela de posts mostra o título, não o endereço", await evaluate(`document.querySelector('[data-testid=table-posts]')?.innerText.includes(${JSON.stringify(SUBJECT)})`));
  check("a leitura até o fim aparece como 100%", await evaluate(`document.querySelector('[data-testid=table-posts]')?.innerText.includes('100%')`));
  check("o gráfico tem uma barra por dia", await evaluate(`document.querySelector("[data-testid=series]").getAttribute("data-days") === "30" && !!document.querySelector("[data-testid=series] svg")`));
  await clickText("7 dias");
  check("o período 7 dias entra no endereço e no gráfico", await waitFor(`location.search.includes('dias=7') && document.querySelector('[data-testid=series]').getAttribute("data-days") === "7" && !!document.querySelector("[data-testid=series] svg")`));
  await shot("2-analytics-7-dias");
  await clickText("30 dias");
  await waitFor(`!location.search.includes('dias=')`);
  await evaluate(`document.querySelector('[data-testid=table-telas]').scrollIntoView({ block: 'start' })`);
  await sleep(400);
  await shot("4-analytics-telas-e-caminhos");
  await evaluate(`document.querySelector('[data-scroll-root]').scrollTo(0, 99999)`);
  await sleep(400);
  await shot("5-analytics-rankings");
  await clickText("Painel");
  check("o Painel leva ao Analytics", await waitFor(`!!document.querySelector('a[href="/analytics"]')`));

  console.log("Barra lateral, carregamento e menu da conta");
  await go("/dashboard", hasText("Olá"));
  const side = () => evaluate(`document.querySelector('aside[aria-label="Barra lateral"]').innerText`);
  check("o grupo se chama 'Área do autor', sem o selo 'login'", /área do autor/i.test(await side()) && !/\blogin\b/i.test(await side()));
  const order = await evaluate(`[...document.querySelectorAll('nav[aria-label="Área do autor"] a')].map((a) => a.getAttribute('aria-label')).join('|')`);
  check("a ordem é Painel, Análises, Rascunhos, Mensagens, Configurações", order === "Painel|Análises|Rascunhos|Mensagens|Configurações");
  check("não sobrou 'Analytics' em inglês na barra", !/analytics/i.test(await side()));
  await admin.send("Network.enable");
  await admin.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  await clickText("Análises");
  check("com a rede lenta aparece o esqueleto da tela, não só um círculo", await waitFor(`!!document.querySelector('[role=status][aria-label="Carregando as análises"]')`, 6000));
  await sleep(300);
  await shot("6-carregando");
  await admin.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  check("depois o esqueleto dá lugar aos números", await waitFor(`!!document.querySelector('[data-testid=series]') && !document.querySelector('[role=status][aria-label="Carregando as análises"]')`, 20000));
  // The global pending page (a screen without its own): open a message that is not in the cache yet, on a slow network.
  withD1((db) =>
    db.prepare("insert into message (id, name, email, subject, body, client_hash, created_at) values (?, ?, ?, ?, ?, ?, ?)")
      .run(crypto.randomUUID(), "Pessoa Prova", "pessoa@example.com", "Prova pending", "Mensagem criada só para a prova do pending global.", "prova-analytics", Date.now()),
  );
  await go("/mensagens", hasText("Prova pending"));
  await admin.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  await clickText("Prova pending");
  check("a tela de pending global aparece com o companheiro e a barra", await waitFor(`!!document.querySelector('[role=status] .loader-bar') && document.body.innerText.includes('Carregando…')`, 8000));
  await sleep(500);
  await shot("8-pending-global");
  await admin.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  check("depois a mensagem abre no lugar do pending", await waitFor(`!!document.querySelector('[data-testid=message-body]') && !document.querySelector('.loader-bar')`, 20000));
  await go("/analytics", () => !!document.querySelector("[data-testid=series]"));
  await evaluate(`document.querySelector('button[aria-label^="Menu da conta"]').click()`);
  check("a linha da conta abre um menu", await waitFor(`document.querySelectorAll('[role=menuitem]').length >= 4`));
  check("clicar na linha NÃO desloga", await evaluate(`location.pathname === '/analytics'`));
  const items = await evaluate(`[...document.querySelectorAll('[role=menuitem]')].map((i) => i.innerText.trim()).join('|')`);
  check("o menu tem Painel, Análises, Configurações e, por último, Sair da conta", items === "Painel|Análises|Configurações|Sair da conta");
  await shot("7-menu-da-conta");
  await evaluate(`[...document.querySelectorAll('[role=menuitem]')].find((i) => i.innerText.includes('Sair da conta')).click()`);
  check("'Sair da conta' encerra a sessão e volta ao site", await waitFor(`location.pathname === '/'`));
  await go("/dashboard", () => true);
  check("sem sessão, o painel manda para o login", await waitFor(`location.pathname === '/login'`));

  console.log("Celular (o autor entra de novo)");
  let signedIn = false;
  for (let attempt = 0; attempt < 3 && !signedIn; attempt += 1) {
    await go("/login", hasText("Esqueci a senha"));
    await sleep(500);
    await fill("email", author.email);
    await fill("password", author.password);
    await evaluate(`document.querySelector('button[type=submit]').click()`);
    signedIn = await waitText("Olá, Autor", 8000);
  }
  check("o autor entra de novo", signedIn);

  await viewport(390, 844, true);
  await go("/analytics", () => !!document.querySelector("[data-testid=series]"));
  check("sem rolagem horizontal na página", await noHScroll());
  await shot("3-analytics-celular");
  check("a página não mostra erro", !(await text()).includes("Algo deu errado"));
  // Already on the committed code (prove-mensagens shows it too): opening an author screen with no session renders the
  // frame on the server and the client redirects to /login before hydrating. Not this feature's; everything else must be clean.
  const unexpected = admin.consoleErrors.filter((e) => !String(e).startsWith("Uncaught Error: Hydration failed"));
  if (unexpected.length) {console.log(unexpected);}
  check("sem exceções no console do autor (fora o desencontro de hidratação conhecido no redirecionamento ao login)", unexpected.length === 0);
} finally {
  visitor?.close();
  admin?.close();
  withD1((db) => {
    db.prepare("delete from analytics_event where created_at >= ?").run(startedAt);
    db.prepare("delete from post where slug = ?").run(SLUG);
    db.prepare("delete from message where client_hash = ?").run("prova-analytics");
  });
  removeAuthor(author);
  await stack.stop();
}
