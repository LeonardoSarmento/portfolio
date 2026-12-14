#!/usr/bin/env node
// Proof for the phone navigation (drawer and bottom bar), against the REAL local stack. Screenshots
// go to proof/gaveta/; open each PNG before claiming "done".
//
//   node scripts/prove-gaveta.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/gaveta", name: "gaveta" });
  const { go, shot, evaluate, viewport, noHScroll, textFits, send } = b;
  const drawerOpen = () => evaluate(`!!document.querySelector('[role=dialog][aria-label=Menu]') && getComputedStyle(document.querySelector('[role=dialog][aria-label=Menu]')).visibility !== 'hidden'`);
  const path = () => evaluate(`location.pathname`);
  const visible = (sel) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'; })()`);
  const esc = async () => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(500);
  };

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/posts", hasText("Wordle"));
  check("o botão de menu aparece", await visible('button[aria-label="Abrir menu"]'));
  check("a barra lateral de desktop some no celular", !(await visible('aside[aria-label="Barra lateral"]')));
  check("a barra inferior tem as quatro pastas", await evaluate(`[...document.querySelectorAll('nav[aria-label="Navegação inferior"] a')].map((a) => a.innerText.trim()).join() === 'Posts,Projetos,Sobre,Contato'`));
  check("os alvos da barra inferior têm ao menos 48 px", await evaluate(`[...document.querySelectorAll('nav[aria-label="Navegação inferior"] a')].every((a) => a.getBoundingClientRect().height >= 48)`));
  check("o item da pasta atual está marcado", await evaluate(`document.querySelector('nav[aria-label="Navegação inferior"] a[data-status=active]')?.innerText.trim() === 'Posts'`));
  check("sem rolagem horizontal", await noHScroll());
  await shot("1-lista-com-barra-inferior");

  console.log("Gaveta");
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(700);
  check("o botão abre a gaveta", await drawerOpen());
  const width = await evaluate(`Math.round(document.querySelector('[role=dialog][aria-label=Menu]').getBoundingClientRect().width)`);
  console.log("  largura da gaveta:", width);
  check("a gaveta tem a largura do protótipo (316 px)", width === 316);
  const drawer = await evaluate(`document.querySelector('[role=dialog][aria-label=Menu]').innerText`);
  check("tem busca, pastas e o convite para entrar", ["Buscar em tudo", "Posts", "Projetos", "Sobre", "Contato", "Entrar"].every((t) => drawer.includes(t)));
  check("os alvos de toque têm ao menos 44 px", await evaluate(`[...document.querySelectorAll('[role=dialog][aria-label=Menu] a, [role=dialog][aria-label=Menu] button')].every((e) => e.getBoundingClientRect().height >= 44)`));
  check("a gaveta acompanha o dedo: a entrada é uma transição de transform", await evaluate(`getComputedStyle(document.querySelector('[role=dialog][aria-label=Menu]')).transitionProperty.includes('transform')`));
  await shot("2-gaveta");

  console.log("Fechar");
  await esc();
  check("Esc fecha a gaveta", !(await drawerOpen()));
  check("e continua na mesma página", (await path()) === "/posts");
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(500);
  await evaluate(`document.querySelector('button[aria-label="Fechar menu"]').click()`);
  await sleep(400);
  check("o botão Fechar fecha a gaveta", !(await drawerOpen()));

  console.log("Navegar pela gaveta");
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(500);
  await evaluate(`[...document.querySelectorAll('[role=dialog][aria-label=Menu] a')].find((a) => a.innerText.trim() === 'Sobre').click()`);
  await sleep(1200);
  check("um link leva à página", (await path()) === "/");
  check("e a gaveta fecha sozinha, sem cobrir a nova página", !(await drawerOpen()));
  check("a página Sobre traz o próprio botão de menu", await visible('button[aria-label="Abrir menu"]'));
  await shot("3-sobre-com-barra-inferior");

  console.log("Toque no mesmo caminho");
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(500);
  await evaluate(`[...document.querySelectorAll('[role=dialog][aria-label=Menu] a')].find((a) => a.innerText.trim() === 'Sobre').click()`);
  await sleep(900);
  check("tocar na pasta onde já está também fecha a gaveta", (await path()) === "/" && !(await drawerOpen()));

  console.log("Crescer a tela com a gaveta aberta");
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(500);
  check("a gaveta está aberta antes de redimensionar", await drawerOpen());
  await viewport(1280, 800, false);
  await sleep(600);
  check("passar do breakpoint fecha a gaveta (a página não fica inerte)", !(await drawerOpen()));
  check("e a página responde a cliques", await evaluate(`(() => { const a = document.querySelector('a[href="/projetos"]'); a.click(); return true; })()`) && (await sleep(1000), (await path()) === "/projetos"));
  await viewport(390, 844, true);
  await go("/", hasText("Oi, eu sou o Leonardo"));

  console.log("Buscar pela gaveta");
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(500);
  await evaluate(`[...document.querySelectorAll('[role=dialog][aria-label=Menu] button')].find((x) => x.innerText.includes('Buscar em tudo')).click()`);
  await sleep(600);
  check("a busca abre e a gaveta fecha", (await evaluate(`!!document.querySelector('dialog[aria-label="Busca global"]')?.open`)) && !(await drawerOpen()));
  await esc();

  console.log("Barra inferior");
  await go("/posts", hasText("Caixa de entrada"));
  await evaluate(`[...document.querySelectorAll('nav[aria-label="Navegação inferior"] a')].find((a) => a.innerText.trim() === 'Contato').click()`);
  await sleep(1200);
  check("a barra inferior navega", (await path()) === "/contato");
  check("o formulário de contato cabe sem rolagem horizontal", await noHScroll());
  await shot("4-contato-com-barra-inferior");

  console.log("320 px");
  await viewport(320, 640, true);
  await go("/posts", hasText("Wordle"));
  check("sem rolagem horizontal a 320 px", await noHScroll());
  check("nenhum texto cortado a 320 px", await textFits());
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(700);
  check("a gaveta cabe a 320 px", (await drawerOpen()) && (await evaluate(`document.querySelector('[role=dialog][aria-label=Menu]').getBoundingClientRect().right <= window.innerWidth`)));
  await shot("5-gaveta-320px");
  await esc();

  console.log("Desktop continua igual");
  await viewport(1280, 800, false);
  await go("/posts", hasText("Wordle"));
  check("sem botão de menu nem barra inferior no desktop", !(await visible('button[aria-label="Abrir menu"]')) && !(await visible('nav[aria-label="Navegação inferior"]')));
  check("a barra lateral volta", await visible('aside[aria-label="Barra lateral"]'));
  await shot("6-desktop");

  for (const m of b.consoleMessages.filter((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)).slice(0, 2)) { console.log(m.slice(0, 700)); }
  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  if (b.consoleErrors.length > 0) { console.log(b.consoleErrors.slice(0, 3).join("\n").slice(0, 900)); }
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
