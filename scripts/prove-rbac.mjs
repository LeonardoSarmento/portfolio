#!/usr/bin/env node
// Proof, against the REAL local stack, of the visual RBAC (ADR 0016): author-only controls are drawn for the
// author and for nobody else. Three people are checked on the same screens:
//   - a visitor (no account): never sees the "Ver como" switch, "Escrever post", Rascunhos, Mensagens, Painel,
//     "Editar" or "Editar fotos"; the N shortcut and the search action do nothing; the author's screens send
//     them to the login;
//   - an account that is NOT the author (a session, but another e-mail): the same, and the author's screens
//     send them away instead of opening;
//   - the author: sees everything, and "Ver como Visitante" previews the site without any of it.
// It also proves the empty reading area (the companion with a line of its own and a way in).
// Screenshots go to proof/rbac/; open each PNG before claiming "done".
//
//   node scripts/prove-rbac.mjs     (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const OUT = "proof/rbac";

/** Every author-only control that is on screen, by what it is. Empty means a visitor's page. */
const FIND = `(() => {
  const found = [];
  const has = (label, ok) => { if (ok) { found.push(label); } };
  has('Ver como', !!document.querySelector('[aria-label="Ver como"]'));
  has('link /escrever', !!document.querySelector('a[href^="/escrever"]'));
  has('link /rascunhos', !!document.querySelector('a[href="/rascunhos"]'));
  has('link /mensagens', !!document.querySelector('a[href^="/mensagens"]'));
  has('link /dashboard', !!document.querySelector('a[href="/dashboard"]'));
  has('Editar fotos', [...document.querySelectorAll('button')].some((x) => x.innerText.trim() === 'Editar fotos'));
  has('Editar', [...document.querySelectorAll('a, button')].some((x) => /^Editar\\b/.test(x.innerText.trim()) && x.offsetParent));
  has('nav Autor', !!document.querySelector('nav[aria-label="Autor"]'));
  return found;
})()`;

const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);

let author;
let visitor;
let b;
try {
  author = await bootstrapAuthor(stack);

  console.log("Visitante: nada de autor em nenhuma tela");
  visitor = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "visitante" });
  await visitor.viewport(1280, 900, false);
  await visitor.go("/posts", hasText("Caixa de entrada"));
  const slug = await visitor.evaluate(`document.querySelector('a[href^="/posts/"]').getAttribute('href').split('?')[0].split('/')[2]`);
  for (const [name, path, ready] of [
    ["Sobre", "/", "Trajetória"],
    ["lista de posts", "/posts", "Caixa de entrada"],
    ["um post", `/posts/${slug}`, "Caixa de entrada"],
    ["projetos", "/projetos", "Projetos"],
    ["contato", "/contato", "Vamos conversar?"],
  ]) {
    await visitor.go(path, hasText(ready));
    await sleep(600);
    const found = await visitor.evaluate(FIND);
    check(`visitante em ${name}: nenhum controle de autor (${found.join(", ") || "nenhum"})`, found.length === 0);
  }
  await visitor.go(`/posts/${slug}`, hasText("Caixa de entrada"));
  await sleep(500);
  await visitor.shot("01-visitante-no-post");

  await visitor.go("/posts", hasText("Caixa de entrada"));
  await visitor.press("n");
  await sleep(500);
  check("visitante: a tecla N não abre o editor", await visitor.evaluate(`location.pathname === '/posts'`));
  await visitor.evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.includes('Buscar em tudo')).click()`);
  await sleep(600);
  check("visitante: a busca global não oferece “Escrever um post novo”", await visitor.evaluate(`!document.body.innerText.includes('Escrever um post novo') && !document.body.innerText.includes('Escrever post sobre')`));
  await visitor.press("Escape");

  for (const path of ["/escrever", "/rascunhos", "/mensagens", "/dashboard"]) {
    await visitor.go(path, hasText("Esqueci a senha"));
    check(`visitante em ${path}: vai para o login`, await visitor.evaluate(`location.pathname === '/login'`));
  }

  await visitor.viewport(390, 844, true);
  await visitor.go("/posts", hasText("Caixa de entrada"));
  check("visitante no celular: a gaveta não tem a seção Autor", await visitor.evaluate(`!document.querySelector('nav[aria-label="Autor"]')`));

  console.log("Conta que não é a do autor: tem sessão, mas nada de autor");
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "conta" });
  await b.viewport(1280, 900, false);
  check("a conta entra pela tela", await loginThroughTheScreen(b, author));
  const original = withD1((db) => db.prepare("select email from user where id = ?").get(author.id).email);
  withD1((db) => db.prepare("update user set email = ? where id = ?").run("outra.pessoa@example.com", author.id));
  const me = (browser) => browser.evaluate(`fetch('${stack.serverUrl}/trpc/me?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: {} }))}', { credentials: 'include' }).then((r) => r.json()).then((j) => j[0]?.result?.data?.author)`);
  await b.go("/posts", hasText("Caixa de entrada"));
  await sleep(1200);
  check("o servidor diz que essa conta não é a do autor (me.author = false)", (await me(b)) === false);
  for (const [name, path, ready] of [["Sobre", "/", "Trajetória"], ["lista de posts", "/posts", "Caixa de entrada"], ["um post", `/posts/${slug}`, "Caixa de entrada"]]) {
    await b.go(path, hasText(ready));
    await sleep(1200);
    const found = await b.evaluate(FIND);
    check(`conta sem ser o autor em ${name}: nenhum controle de autor (${found.join(", ") || "nenhum"})`, found.length === 0);
  }
  await b.shot("02-conta-que-nao-e-o-autor");
  for (const path of ["/escrever", "/rascunhos", "/mensagens", "/dashboard"]) {
    await b.go(path, hasText("Sem permissão"));
    check(`conta sem ser o autor em ${path}: a tela do autor não abre e a página diz "Sem permissão" (403)`, (await b.evaluate(`location.pathname === '${path}'`)) && (await b.text()).includes("Sem permissão") && (await b.text()).includes("403"));
    check(`conta sem ser o autor em ${path}: nenhum controle de autor aparece`, (await b.evaluate(FIND)).length === 0);
  }
  await b.shot("07-sem-permissao");
  check("a página de sem permissão oferece o caminho de volta e a troca de conta", (await b.text()).includes("Voltar ao início") && (await b.text()).includes("Sair e trocar de conta"));

  console.log("Autor: vê tudo, e “Ver como Visitante” mostra o site sem nada disso");
  withD1((db) => db.prepare("update user set email = ? where id = ?").run(original, author.id));
  await b.go("/posts", hasText("Caixa de entrada"));
  await sleep(1500);
  check("o servidor diz que é o autor (me.author = true)", (await me(b)) === true);
  const authorUi = await b.evaluate(FIND);
  for (const wanted of ["link /escrever", "link /rascunhos", "link /mensagens", "link /dashboard"]) {
    check(`autor na lista de posts: aparece ${wanted}`, authorUi.includes(wanted));
  }
  await b.go(`/posts/${slug}`, hasText("Caixa de entrada"));
  await sleep(1500);
  const onPost = await b.evaluate(FIND);
  check("autor num post: aparecem “Ver como” e “Editar”", onPost.includes("Ver como") && onPost.includes("Editar"));
  await b.shot("03-autor-no-post");
  await b.evaluate(`[...document.querySelectorAll('[aria-label="Ver como"] button')].find((x) => x.innerText.trim() === 'Visitante').click()`);
  await sleep(600);
  const previewing = await b.evaluate(FIND);
  check(`“Ver como Visitante”: some tudo, menos o próprio seletor (${previewing.join(", ")})`, previewing.length === 1 && previewing[0] === "Ver como");
  await b.shot("04-autor-vendo-como-visitante");
  await b.evaluate(`[...document.querySelectorAll('[aria-label="Ver como"] button')].find((x) => x.innerText.trim() === 'Autor').click()`);
  await sleep(600);
  check("“Ver como Autor” traz os controles de volta", (await b.evaluate(FIND)).includes("Editar"));
  await b.go("/", hasText("Trajetória"));
  await sleep(1200);
  check("autor no Sobre: aparece “Editar fotos”", (await b.evaluate(FIND)).includes("Editar fotos"));

  console.log("Área de leitura vazia: o companion comenta");
  await visitor.viewport(1280, 900, false);
  await visitor.go("/posts", hasText("Caixa de entrada"));
  check("em /posts o painel vazio tem o companion, com a contagem de posts e um caminho", await visitor.waitFor(`(() => { const e = document.querySelector('[data-testid=empty-reading]'); return !!e && /posts? esperando/.test(e.innerText) && [...e.querySelectorAll('a')].some((a) => a.innerText.includes('Ler o mais recente')); })()`));
  check("o texto antigo “Selecione um e-mail para ler.” saiu", await visitor.evaluate(`!document.body.innerText.includes('Selecione um e-mail para ler')`));
  check("o avatar do companion está desenhado (canvas com tamanho)", await visitor.waitFor(`(() => { const c = document.querySelector('[data-testid=empty-reading] canvas'); return !!c && c.getBoundingClientRect().height >= 60; })()`));
  await sleep(800);
  await visitor.shot("05-leitura-vazia-posts");
  await visitor.evaluate(`[...document.querySelectorAll('[data-testid=empty-reading] a')].find((a) => a.innerText.includes('Ler o mais recente')).click()`);
  check("“Ler o mais recente” abre um post", await visitor.waitFor(`location.pathname.startsWith('/posts/')`));
  await visitor.go("/projetos", hasText("Projetos"));
  check("em /projetos o painel vazio também tem o companion, com um caminho", await visitor.waitFor(`(() => { const e = document.querySelector('[data-testid=empty-reading]'); return !!e && /projetos/.test(e.innerText) && [...e.querySelectorAll('a')].some((a) => a.getAttribute('href')?.startsWith('/projetos/')); })()`));
  await visitor.waitFor(`!!document.querySelector('[data-testid=empty-reading] canvas')`);
  await sleep(800);
  await visitor.shot("06-leitura-vazia-projetos");

  check("sem exceções não tratadas no console", visitor.consoleErrors.length === 0 && b.consoleErrors.length === 0);
} finally {
  visitor?.close();
  b?.close();
  removeAuthor(author);
  await stack.stop();
}
