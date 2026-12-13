#!/usr/bin/env node
// Proof for the site's languages (pt-BR, en-US, zh-CN) against the REAL local stack: the address decides the language
// (/en/..., /zh/..., no prefix is Portuguese), the server renders it (html lang, title, the sidebar and drawer texts),
// links keep the language while navigating, the switcher moves to the same page in another language, and a reload
// keeps it with no hydration error. Captures go to proof/idiomas/; open each PNG before claiming "done".
//
//   node scripts/prove-idiomas.mjs          (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/idiomas", name: "idiomas" });
  const { go, shot, evaluate, viewport } = b;
  const SIDE = "aside[aria-label]";
  const folders = (selector = SIDE) => evaluate(`[...document.querySelectorAll("${selector} nav a")].map((a) => a.getAttribute('aria-label')).filter(Boolean).join('|')`);
  const lang = () => evaluate(`document.documentElement.lang`);

  await viewport(1360, 1000, false);

  console.log("Português (sem prefixo)");
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(700);
  check("html lang é pt-BR", (await lang()) === "pt-BR");
  check("o título é o original", (await evaluate(`document.title`)) === "Leonardo Sarmento · Portfólio");
  check("a sidebar fala português", (await folders()).includes("Posts|Projetos|Sobre|Contato|Arquivo"));
  check("os links não ganham prefixo", await evaluate(`[...document.querySelectorAll("${SIDE} nav[aria-label=Pastas] a")].every((a) => !/^\\/(en|zh)(\\/|$)/.test(a.getAttribute('href')))`));
  await shot("1-portugues");

  console.log("English (/en)");
  await go("/en/posts", () => document.documentElement.lang === "en-US");
  await sleep(900);
  check("html lang é en-US", (await lang()) === "en-US");
  check("o título está em inglês", (await evaluate(`document.title`)) === "Leonardo Sarmento · Portfolio");
  check("a sidebar fala inglês", (await folders()).includes("Posts|Projects|About|Contact|Archive"));
  check("as vistas falam inglês", (await folders()).includes("Unread|Starred|Read later|Archived"));
  check("os links da sidebar levam o prefixo /en", await evaluate(`[...document.querySelectorAll("aside[aria-label] nav[aria-label=Folders] a")].every((a) => /^\\/en(\\/|$)/.test(a.getAttribute('href')))`));
  check("a lista de posts continua aparecendo (rota sem prefixo por baixo)", (await evaluate(`document.querySelectorAll('section[aria-label="Lista de posts"] a[href*="/posts/"]').length`)) > 0 || (await evaluate(`document.querySelectorAll('a[href*="/en/posts/"]').length`)) > 0);
  await shot("2-english");

  console.log("Navegar mantém o idioma");
  await evaluate(`document.querySelector("aside[aria-label] nav[aria-label=Folders] a[href='/en/projetos']").click()`);
  await sleep(1200);
  check("clicar em Projects vai para /en/projetos", (await evaluate(`location.pathname`)) === "/en/projetos");
  check("e a sidebar continua em inglês", (await folders()).includes("Projects"));
  await evaluate(`document.querySelector("aside[aria-label] nav[aria-label=Folders] a[href='/en']").click()`);
  await sleep(1200);
  check("About leva para /en (a raiz do idioma)", (await evaluate(`location.pathname`)) === "/en");

  console.log("中文 (/zh)");
  await go("/zh/posts", () => document.documentElement.lang === "zh-CN");
  await sleep(900);
  check("html lang é zh-CN", (await lang()) === "zh-CN");
  check("o título está em chinês", (await evaluate(`document.title`)) === "Leonardo Sarmento · 作品集");
  check("a sidebar fala chinês", (await folders()).includes("文章|项目|关于|联系|归档"));
  await shot("3-zhongwen");

  console.log("As telas do visitante em inglês e em chinês");
  const text = () => evaluate(`document.body.innerText`);
  // Some headings are drawn in capitals by the stylesheet: compare without case.
  const has = (haystack, needle) => haystack.toLowerCase().includes(needle.toLowerCase());
  await go("/en", hasText("Hi, I'm Leonardo"));
  await sleep(900);
  let body = await text();
  check("Sobre em inglês: apresentação, botões e seções", has(body, "Write a message") && has(body, "See résumé") && has(body, "Career") && has(body, "How I work") && !has(body, "Escrever mensagem"));
  check("Sobre em inglês: a trajetória e as datas", has(body, "Software Developer (mid-level)") && /Feb 2023 – Mar 2024/.test(body));
  await shot("8-sobre-english");
  await go("/zh", hasText("你好，我是 Leonardo"));
  await sleep(900);
  body = await text();
  check("Sobre em chinês: apresentação, botões e seções", has(body, "写留言") && has(body, "查看简历") && has(body, "经历") && has(body, "我的工作方式"));
  check("Sobre em chinês: as datas", /2023年2月 – 2024年3月/.test(body));
  await shot("9-sobre-zhongwen");
  await go("/en/projetos", (() => document.body.innerText.toLowerCase().includes("all projects")));
  await sleep(700);
  check("Projetos em inglês", has(await text(), "story behind it") && has(await text(), "All projects") && !has(await text(), "Todos os projetos"));
  await go("/en/contato", (() => document.body.innerText.toLowerCase().includes("talk to me")));
  await sleep(700);
  body = await text();
  check("Contato em inglês", has(body, "Shall we talk?") && has(body, "Social media") && !has(body, "Vamos conversar"));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.textContent.includes('Write a message')).click()`);
  await sleep(900);
  check("a janela de nova mensagem fala inglês", await evaluate(`!!document.querySelector('[aria-label="New message"]') && document.body.innerText.includes('Quick subjects') || document.body.innerText.includes('Work proposal')`));
  await shot("10-nova-mensagem-english");
  await go("/zh/arquivo", hasText("归档"));
  await sleep(700);
  check("Arquivo em chinês", has(await text(), "博客的时间胶囊"));
  await go("/en/posts/wordle", hasText("Reply"));
  await sleep(900);
  body = await text();
  check("o leitor de posts em inglês", has(body, "Reply") && has(body, "min read") && has(body, "Keep reading"));
  await shot("11-leitor-english");
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))`);
  await sleep(700);
  check("a busca global fala inglês", await evaluate(`!!document.querySelector('input[placeholder="Search everything"]')`));
  await shot("12-busca-english");
  await go("/en/posts?labels=nao-existe", () => true);
  await sleep(900);
  check("o estado vazio da lista fala inglês", has(await text(), "No e-mail with that label") || has(await text(), "No e-mail here"));

  console.log("Seletor de idioma e de tema (barra do topo)");
  await go("/en/projetos", () => document.documentElement.lang === "en-US");
  await sleep(800);
  const bar = `document.querySelector("header[aria-label=Companion]")`;
  const menuItems = () => evaluate(`[...document.querySelectorAll('[role=menuitem]')].map((x) => x.innerText.trim()).join('|')`);
  const trigger = (re) => `[...${bar}.querySelectorAll('button')].find((x) => /${re}/.test(x.getAttribute('aria-label') ?? ''))`;
  check("a barra do topo tem o seletor de idioma e o de tema", await evaluate(`!!${trigger("^Language")} && !!${trigger("^Theme")}`));
  check("a barra mostra o idioma atual no botão", await evaluate(`${trigger("^Language")}.innerText.includes('EN')`));
  await evaluate(`${trigger("^Language")}.click()`);
  await sleep(500);
  check("o menu de idioma lista cada idioma na sua língua", (await menuItems()) === "Português|English|中文");
  await shot("6-menu-idioma");
  await evaluate(`[...document.querySelectorAll('[role=menuitem]')].find((x) => x.innerText.includes('中文')).click()`);
  await sleep(2000);
  check("escolher 中文 abre a mesma página em chinês", (await evaluate(`location.pathname`)) === "/zh/projetos" && (await lang()) === "zh-CN");
  await evaluate(`document.querySelector("header[aria-label=小助手] button[aria-label^=语言]").click()`);
  await sleep(500);
  await evaluate(`[...document.querySelectorAll('[role=menuitem]')].find((x) => x.innerText.includes('Português')).click()`);
  await sleep(2000);
  check("escolher Português volta ao endereço sem prefixo", (await evaluate(`location.pathname`)) === "/projetos" && (await lang()) === "pt-BR");

  console.log("Tema");
  const dark = () => evaluate(`document.documentElement.classList.contains('dark')`);
  check("o padrão é o tema escuro", await dark());
  await evaluate(`document.querySelector("header[aria-label=Companheiro] button[aria-label^=Tema]").click()`);
  await sleep(500);
  check("o menu de tema oferece Claro, Escuro e Sistema", (await menuItems()) === "Claro|Escuro|Sistema");
  await evaluate(`[...document.querySelectorAll('[role=menuitem]')].find((x) => x.innerText.includes('Claro')).click()`);
  await sleep(600);
  check("escolher Claro troca a paleta", !(await dark()) && (await evaluate(`document.documentElement.style.colorScheme`)) === "light");
  check("a barra lateral fica clara", await evaluate(`(() => { const [r, g, b] = getComputedStyle(document.querySelector(\"aside\")).backgroundColor.match(/[0-9.]+/g).map(Number); return r > 200 && g > 200 && b > 200; })()`));
  await shot("7-tema-claro");
  await go("/projetos", hasText("Projetos"));
  await sleep(700);
  check("a escolha vale depois de recarregar (sem piscar escuro)", !(await dark()));
  await evaluate(`document.querySelector("header[aria-label=Companheiro] button[aria-label^=Tema]").click()`);
  await sleep(500);
  await evaluate(`[...document.querySelectorAll('[role=menuitem]')].find((x) => x.innerText.includes('Escuro')).click()`);
  await sleep(500);
  check("voltar ao Escuro", await dark());

  console.log("SEO: canonical e hreflang");
  await go("/en/projetos", () => document.documentElement.lang === "en-US");
  const links = await evaluate(`[...document.querySelectorAll('link[rel=canonical],link[rel=alternate][hreflang]')].map((l) => l.getAttribute('rel') + ' ' + (l.getAttribute('hreflang') ?? '-') + ' ' + l.getAttribute('href')).join('\\n')`);
  check("o canonical aponta para o endereço do idioma, no domínio do site", links.includes("canonical - https://leosarmento.com/en/projetos"));
  check("há um alternate por idioma e o x-default", ["pt-BR https://leosarmento.com/projetos", "en-US https://leosarmento.com/en/projetos", "zh-CN https://leosarmento.com/zh/projetos", "x-default https://leosarmento.com/projetos"].every((x) => links.includes(`alternate ${x}`)));

  console.log("Erro 404 e o menu do celular");
  await go("/en/nao-existe", () => document.body.innerText.includes("Page not found"));
  check("a página 404 fala inglês", await evaluate(`document.body.innerText.includes('Page not found')`));
  await shot("4-404-english");
  await viewport(390, 844, true);
  await go("/zh/posts", () => document.documentElement.lang === "zh-CN");
  await sleep(700);
  await evaluate(`document.querySelector('button[aria-label="打开菜单"]').click()`);
  await sleep(900);
  check("a gaveta do celular fala chinês e tem o seletor", await evaluate(`(() => { const d = document.querySelector('dialog[aria-label="菜单"]'); return !!d && d.innerText.includes('文章') && !!d.querySelector("a[lang='en-US']") && !!d.querySelector('[aria-pressed]'); })()`));
  await shot("5-gaveta-zhongwen");

  check("sem erros de hidratação em nenhum idioma", !b.consoleMessages.some((m) => /hydrat|did not match/i.test(m)));
  check("sem exceções no console", b.consoleErrors.length === 0);
  if (b.consoleErrors.length) {
    console.log(b.consoleErrors);
  }
} finally {
  b?.close();
  await stack.stop?.();
}
