#!/usr/bin/env node
// Every screen of the design (prototype canvas) against the REAL local stack, in the sizes of the
// design boards: 1360 px for desktop, 390 px for phone. The editor needs the author, so the account
// is created through the real sign-up during a bootstrap window and removed at the end. Captures go
// to proof/telas/; open each PNG and compare it with its board before claiming "done".
//
//   node scripts/prove-telas.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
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
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/telas", name: "telas" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits, send, insertText } = b;
  const desktop = () => viewport(1360, 1000, false);
  const phone = () => viewport(390, 844, true);
  const settle = (ms = 700) => sleep(ms);
  const key = async (k, code = k, modifiers = 0) => {
    for (const type of ["keyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", { type, key: k, code, modifiers, windowsVirtualKeyCode: k === "?" ? 191 : k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0, text: type === "keyDown" && k.length === 1 ? k : undefined });
    }
    await settle(300);
  };
  const clickText = (selector, label) => evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.trim().includes(${JSON.stringify(label)}))?.click()`);

  await desktop();
  console.log("01 · post aberto");
  await go("/posts/wordle", hasText("Wordle"));
  await settle(900);
  await shot("01-post-desktop");
  check("a barra lateral tem 272 px", (await evaluate(`Math.round(document.querySelector('aside[aria-label="Barra lateral"]').getBoundingClientRect().width)`)) === 272);
  check("a lista tem 340 px", (await evaluate(`Math.round(document.querySelector('section[aria-label="Lista de posts"]').getBoundingClientRect().width)`)) === 340);
  check("o sumário aparece à direita", await evaluate(`!!document.querySelector('aside[aria-label="Neste e-mail"] a')`));
  // The attachments are real now (post.attachments); this seeded post has none, so the column shows none and invents none. Uploading and reading them is proved in prove-anexos.mjs.
  check("os anexos são os reais: o post de exemplo não tem, e nada simulado aparece", await evaluate(`!document.querySelector('aside[aria-label="Neste e-mail"]').innerText.includes('greeting.ts') && !/Anexos/.test(document.querySelector('aside[aria-label="Neste e-mail"]').innerText)`));
  check("não há cabeçalho superior com links soltos", !(await evaluate(`!!document.querySelector('nav[aria-label=Principal]')`)));
  check("sem rolagem horizontal", await noHScroll());
  // RBAC: a visitor never sees the author's controls, nor the "Ver como" switch that previews them (proved with the real author in prove-rbac.mjs).
  check("visitante: não há “Ver como”, Escrever post nem Editar", await evaluate(`!document.querySelector('[aria-label="Ver como"]') && ![...document.querySelectorAll('a, button')].some((x) => /^(Escrever post|Editar)/.test(x.innerText.trim()))`));

  console.log("02 · busca global");
  await key("k", "KeyK", 2);
  await evaluate(`document.querySelector('dialog[aria-label="Busca global"] input').focus()`);
  await insertText("tanstack");
  await settle(1100);
  check("a busca abre com resultados e prévia", (await evaluate(`document.querySelectorAll('#search-results [role=option]').length`)) >= 1);
  await shot("02-busca");
  await key("Escape", "Escape");

  console.log("06 · atalhos");
  await settle(500);
  await evaluate(`document.activeElement?.blur()`);
  await key("?", "Slash", 8);
  await settle(400);
  check("o painel de atalhos abre", await evaluate(`!!document.querySelector('dialog[aria-label="Atalhos de teclado"]')?.open`));
  await shot("06-atalhos");
  await key("Escape", "Escape");

  console.log("09 · anexo");
  // `?anexo=` carries an attachment id now. An id that does not exist must not open a sheet or break the page (the real sheet is proved in prove-anexos.mjs).
  await go("/posts/wordle?anexo=00000000-0000-4000-8000-000000000000", hasText("Wordle"));
  await settle(900);
  check("um anexo que não existe não abre a folha e a página segue de pé", await evaluate(`!document.querySelector('dialog[aria-label^="Anexo"]')?.open && document.body.innerText.includes('Wordle')`));
  await shot("09-anexo");

  console.log("04 · projetos e 10 · ficha");
  await go("/projetos/data-table", hasText("DataTable"));
  await settle();
  await shot("04-projetos");
  await go("/projetos/data-table?ficha=true", hasText("DataTable"));
  await settle(900);
  await shot("10-ficha");

  console.log("14 · sobre, 05 · contato, 15/17/18/19 · especificações");
  await go("/", hasText("Oi, eu sou"));
  await settle(900);
  await shot("14-sobre");
  await go("/contato", hasText("Vamos conversar?"));
  await settle(900);
  await shot("05-contato");
  await go("/design/estados", hasText("Vazio, carregando"));
  await settle(900);
  await shot("15-estados");
  await go("/design/avatar", hasText("seis estados"));
  await settle(1200);
  await shot("17-avatar");
  await go("/design/movimento", hasText("O que anima"));
  await settle();
  await shot("18-movimento");
  await go("/design/pior-caso", hasText("Caixa de entrada"));
  await settle();
  await shot("19-pior-caso");
  check("o pior caso não gera rolagem horizontal", await noHScroll());
  check("o 404 mostra o estado de design", await (async () => { await go("/posts/nao-existe", hasText("não encontrado")); return (await text()).includes("Caixa de entrada"); })());
  await shot("15b-404");

  console.log("03 · editor e 11 · histórico (autor)");
  await loginThroughTheScreen(b, author);
  await settle(800);
  await go("/escrever", hasText("Detalhes do e-mail"));
  await settle(1200);
  await shot("03-editor");
  check("o editor tem barra superior, modos e inspetor", (await text()).includes("Salvar rascunho") && (await text()).includes("Publicar") && (await text()).toLowerCase().includes("pronto para publicar"));
  const mode = (name) => evaluate(`document.querySelector('[aria-label="Modo de edição"] [aria-label="${name}"]')?.click()`);
  const pressedMode = () => evaluate(`[...document.querySelectorAll('[aria-label="Modo de edição"] [aria-pressed=true]')].map((e) => e.getAttribute('aria-label')).join()`);
  await mode("Markdown");
  await settle(600);
  check("o modo Markdown mostra a fonte, não o editor visual", (await pressedMode()) === "Markdown" && (await evaluate(`document.getElementById('body')?.tagName === 'TEXTAREA'`)));
  await shot("03b-editor-markdown");
  await mode("Prévia");
  await settle(600);
  check("o modo Prévia mostra o cartão do leitor", (await pressedMode()) === "Prévia" && (await evaluate(`!!document.querySelector('[data-testid=preview]')`)));
  await shot("03c-editor-previa");
  await mode("Editar");
  await settle(400);
  // (clicar em Histórico só abre a folha de um post salvo)
  await settle(900);
  // The history is the saved post's (post.versions): in a post not yet saved the link is off, with the reason. The real sheet is proved in prove-anexos.mjs.
  check("num post ainda não salvo o Histórico está desligado", await evaluate(`[...document.querySelectorAll('button, a')].some((x) => x.textContent.includes('Histórico') && (x.disabled || x.getAttribute('aria-disabled') === 'true'))`));
  await shot("11-historico");

  await phone();
  console.log("07 · lista, 08 · leitura, 12 · filtros, 13 · ações, 16 · gaveta");
  await go("/posts", hasText("Caixa de entrada"));
  await settle();
  await shot("07-lista-celular");
  check("a lista do celular tem a barra inferior", await evaluate(`!!document.querySelector('nav[aria-label="Navegação inferior"]')`));
  await evaluate(`document.querySelector('button[aria-label="Filtrar e ordenar"]').click()`);
  await settle(900);
  await shot("12-filtros-celular");
  await go("/posts/wordle", hasText("Wordle"));
  await settle();
  await shot("08-leitura-celular");
  check("sem rolagem horizontal no celular", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await go("/posts/wordle?acoes=true", hasText("Wordle"));
  await settle(900);
  await shot("13-acoes-celular");
  await go("/posts", hasText("Caixa de entrada"));
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await settle(900);
  await shot("16-gaveta-celular");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((m) => /hydrat|did not match|invalid|empty string was passed/i.test(m)));
  console.log("  console:", b.consoleMessages.slice(0, 5), b.consoleErrors.slice(0, 3));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  removeAuthor(author);
  await stack.stop();
}
