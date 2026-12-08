#!/usr/bin/env node
// Screens of the design (prototype canvas) against the REAL local stack, in the same sizes as the
// design boards: 1360 px for desktop, 390 px for phone. Captures go to proof/telas/; open each PNG
// and compare with its board before claiming "done".
//
//   node scripts/prove-telas.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/telas", name: "telas" });
  const { go, shot, evaluate, viewport, noHScroll, textFits } = b;
  const desktop = () => viewport(1360, 1000, false);
  const phone = () => viewport(390, 844, true);
  const settle = (ms = 700) => sleep(ms);

  await desktop();
  await go("/posts/wordle", hasText("Wordle"));
  await settle(900);
  await shot("01-post-desktop");
  check("a barra lateral tem 272 px", (await evaluate(`Math.round(document.querySelector('aside[aria-label="Barra lateral"]').getBoundingClientRect().width)`)) === 272);
  check("a lista tem 340 px", (await evaluate(`Math.round(document.querySelector('section[aria-label="Lista de posts"]').getBoundingClientRect().width)`)) === 340);
  check("não há cabeçalho superior com links soltos", !(await evaluate(`!!document.querySelector('nav[aria-label=Principal]')`)));
  check("sem rolagem horizontal", await noHScroll());

  await go("/", hasText("Selecione um e-mail"));
  await shot("01b-lista-desktop");
  await go("/projetos/data-table", hasText("DataTable"));
  await settle();
  await shot("04-projetos-desktop");
  await go("/projetos/data-table?ficha=true", hasText("DataTable"));
  await settle(900);
  await shot("10-ficha-desktop");
  await go("/sobre", hasText("Oi, eu sou"));
  await settle(900);
  await shot("14-sobre-desktop");
  await go("/contato", hasText("Nova mensagem"));
  await settle(900);
  await shot("05-contato-desktop");

  await phone();
  await go("/", hasText("Caixa de entrada"));
  await settle();
  await shot("07-lista-celular");
  await go("/posts/wordle", hasText("Wordle"));
  await settle();
  await shot("08-leitura-celular");
  check("sem rolagem horizontal no celular", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await go("/posts/wordle?acoes=true", hasText("Wordle"));
  await settle(900);
  await shot("13-acoes-celular");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((m) => /hydrat|did not match|invalid|empty string was passed/i.test(m)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
  console.log("  console:", b.consoleMessages.slice(0, 5), b.consoleErrors.slice(0, 3));
} finally {
  b?.close();
  await stack.stop();
}
