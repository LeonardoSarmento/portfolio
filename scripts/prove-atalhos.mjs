#!/usr/bin/env node
// Proof for the site-wide keyboard shortcuts (C, G I, G P, B, N, ?) and the collapsible side
// navigation, against the REAL local stack. N needs the author: the account is created through the
// real sign-up during a bootstrap window and removed at the end. Real key events go through the
// browser's input protocol. Screenshots go to proof/atalhos/; open each PNG before claiming "done".
//
//   node scripts/prove-atalhos.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let author;
let b;
try {
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/atalhos", name: "atalhos" });
  const { text, go, shot, evaluate, viewport, send } = b;
  const code = (key) => (key === "?" ? "Slash" : `Key${key.toUpperCase()}`);
  const vk = (key) => (key === "?" ? 191 : key.toUpperCase().charCodeAt(0));
  const key = async (k) => {
    const shift = k === "?" ? 8 : 0;
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: code(k), modifiers: shift, windowsVirtualKeyCode: vk(k), text: k });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: code(k), modifiers: shift, windowsVirtualKeyCode: vk(k) });
    await sleep(150);
  };
  const path = () => evaluate(`location.pathname`);
  const helpOpen = () => evaluate(`!!document.querySelector('dialog[aria-label="Atalhos de teclado"]')?.open`);
  const railWidth = () => evaluate(`Math.round(document.querySelector('aside[aria-label="Barra lateral"]').getBoundingClientRect().width)`);

  await viewport(1280, 800, false);

  console.log("Navegação por sequência e tecla");
  await go("/", hasText("Oi, eu sou o Leonardo"));
  await key("g");
  await key("i");
  await sleep(900);
  check("G depois I vai para a caixa de entrada", (await path()) === "/posts");
  await key("g");
  await key("p");
  await sleep(900);
  check("G depois P vai para Projetos", (await path()) === "/projetos");
  await key("c");
  await sleep(900);
  check("C abre a nova mensagem sobre a tela atual, sem sair dela", (await path()) === "/projetos" && (await evaluate(`!!document.querySelector('dialog[aria-label="Nova mensagem"][open]')`)));

  console.log("Atalhos não disparam enquanto se digita");
  await evaluate(`document.getElementById('from').focus()`);
  await key("g");
  await key("i");
  await key("b");
  await key("?");
  await sleep(500);
  check("digitar g i b ? num campo não navega nem abre a ajuda", (await path()) === "/projetos" && !(await helpOpen()));
  check("e as letras entraram no campo", (await evaluate(`document.getElementById('from').value`)).includes("gib?"));

  console.log("Ajuda (?)");
  await go("/posts", hasText("Wordle"));
  await key("?");
  await sleep(400);
  check("? abre o painel de atalhos", await helpOpen());
  const panel = await evaluate(`document.querySelector('dialog[aria-label="Atalhos de teclado"]').innerText`);
  check("lista os atalhos da leitura e da navegação", ["Próximo e-mail", "Recolher barra lateral", "Ir para Projetos", "Busca global", "Nova mensagem"].every((t) => panel.includes(t)));
  check("avisa que desativa ao digitar", panel.includes("desativados enquanto você digita"));
  await shot("1-ajuda");
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(600);
  check("Esc fecha a ajuda", !(await helpOpen()));

  console.log("Com a ajuda aberta, o resto fica quieto");
  await go("/posts/wordle", hasText("Wordle"));
  await key("?");
  await sleep(400);
  await key("c");
  await key("b");
  await sleep(500);
  check("C e B não agem por trás da ajuda", (await path()) === "/posts/wordle" && (await railWidth()) >= 260);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(700);
  check("Esc fecha a ajuda sem mandar o leitor para o início", !(await helpOpen()) && (await path()) === "/posts/wordle");

  console.log("Recolher a barra lateral (B)");
  await go("/posts", hasText("Wordle"));
  check("a barra começa aberta (272 px)", (await railWidth()) >= 260);
  await shot("2-barra-aberta");
  await key("b");
  await sleep(300);
  const narrow = await railWidth();
  console.log("  largura recolhida:", narrow);
  check("B recolhe a barra para o trilho de 64 px", narrow >= 56 && narrow <= 72);
  check("os links continuam acessíveis pelo nome", await evaluate(`['Posts', 'Projetos', 'Sobre'].every((n) => document.querySelector('nav[aria-label=Pastas] a[aria-label="' + n + '"]'))`));
  check("o texto dos links e as labels somem", !(await evaluate(`document.querySelector('aside[aria-label="Barra lateral"]').innerText`)).includes("Projetos"));
  check("a lista de posts segue visível", (await text()).includes("Wordle"));
  await shot("3-barra-recolhida");
  await key("b");
  await sleep(300);
  check("B de novo abre a barra", (await railWidth()) >= 260);

  console.log("Escrever post (N) só com sessão");
  await go("/posts", hasText("Wordle"));
  await key("n");
  await sleep(700);
  check("sem sessão, N não faz nada", (await path()) === "/posts");
  await loginThroughTheScreen(b, author);
  await sleep(800);
  await go("/posts", hasText("Wordle"));
  await key("n");
  await sleep(1200);
  check("com sessão, N abre o editor", (await path()).startsWith("/escrever"));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/posts", hasText("Wordle"));
  await key("?");
  await sleep(400);
  check("a ajuda abre e cabe no celular", (await helpOpen()) && (await evaluate(`document.documentElement.scrollWidth <= window.innerWidth`)));
  await shot("4-ajuda-celular");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  removeAuthor(author);
  await stack.stop();
}
