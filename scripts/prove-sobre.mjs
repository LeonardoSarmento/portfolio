#!/usr/bin/env node
// Proof for the About page, against the REAL local stack. Nothing is invented: facts the author has
// not given show as [PLACEHOLDER]. Screenshots go to proof/sobre/; open each PNG before claiming "done".
//
//   node scripts/prove-sobre.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/sobre", name: "sobre" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits } = b;

  const html = await (await fetch(`${stack.webUrl}/sobre`)).text();
  check("o servidor responde 200 em /sobre", (await fetch(`${stack.webUrl}/sobre`)).status === 200);
  check("o HTML do servidor já traz o título", html.includes("Oi, eu sou o Leonardo"));

  await viewport(1280, 800, false);
  await go("/sobre", hasText("Oi, eu sou o Leonardo"));
  await sleep(700); // let the entrance finish before capturing
  const page = await text();
  check("título, disponibilidade e seções", page.includes("Oi, eu sou o Leonardo") && page.includes("Disponível para") && page.includes("No que trabalho") && page.includes("Ferramentas") && page.includes("Trajetória"));
  check("as ferramentas do site aparecem", ["TanStack", "TypeScript", "Hono", "Cloudflare"].every((t) => page.includes(t)));
  check("o que falta aparece como [PLACEHOLDER], não inventado", (await evaluate(`document.querySelectorAll('[data-placeholder]').length`)) >= 5);
  check("link sem endereço não vira link", await evaluate(`![...document.querySelectorAll('main a')].some((a) => /GitHub|LinkedIn|currículo/i.test(a.textContent))`));
  check("o avatar grande (112 px) está na página", await evaluate(`[...document.querySelectorAll('main article div')].some((d) => d.getBoundingClientRect().width === 112 && d.getBoundingClientRect().height === 112 && d.childElementCount > 0)`));
  check("a assinatura está presente", page.includes("Leonardo Sarmento"));
  check("o título da página é Sobre", (await evaluate(`document.title`)) === "Sobre");
  await shot("1-sobre-desktop");

  console.log("Navegação");
  check("o cabeçalho e a lateral têm o link Sobre", (await evaluate(`[...document.querySelectorAll('a[href="/sobre"]')].length`)) >= 2);
  await evaluate(`[...document.querySelectorAll('main a')].find((a) => a.textContent.trim() === 'Responder').click()`);
  await sleep(1200);
  check("Responder leva ao formulário de contato", (await evaluate(`location.pathname`)) === "/contato");
  await go("/", hasText("Wordle"));
  await evaluate(`document.querySelector('nav a[href="/sobre"]').click()`);
  await sleep(1200);
  check("o link Sobre da lateral abre a página", (await evaluate(`location.pathname`)) === "/sobre");

  console.log("Movimento");
  await go("/sobre", hasText("Oi, eu sou o Leonardo"));
  check("só a entrada escalonada anima (animation-name definido)", await evaluate(`getComputedStyle(document.querySelector('article > *:nth-child(2)')).animationName !== 'none'`));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/sobre", hasText("Oi, eu sou o Leonardo"));
  await sleep(700);
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("2-sobre-celular");
  await viewport(320, 640, true);
  await go("/sobre", hasText("Oi, eu sou o Leonardo"));
  await sleep(700);
  check("sem rolagem horizontal a 320 px", await noHScroll());
  check("nenhum texto cortado a 320 px", await textFits());
  await shot("3-sobre-320px");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
