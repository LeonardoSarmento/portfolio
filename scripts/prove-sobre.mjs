#!/usr/bin/env node
// Proof for the About page, against the REAL local stack. The facts come from the author's own site
// (lib/about.ts); what the author has not given still shows as [PLACEHOLDER], never an invented value.
// The résumé is a real page now (/curriculo, see prove-curriculo.mjs): the button is a link, not a placeholder. Screenshots go to proof/sobre/; open each PNG before claiming "done".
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
  await go("/", hasText("Oi, eu sou o Leonardo"));
  await sleep(700); // let the entrance finish before capturing
  const page = await text();
  check("título, disponibilidade e seções", page.includes("Oi, eu sou o Leonardo") && page.includes("Disponível para") && page.includes("No que trabalho") && page.includes("Ferramentas") && page.includes("Trajetória") && page.includes("Vamos conversar?"));
  check("a apresentação e a trajetória são as do autor", page.includes("Instituto SENAI de Tecnologia") && ["IEL", "FAPES", "XP Educação", "Faculdade do Centro Leste", "Pesquisa e desenvolvimento", "ArcelorMittal"].every((t) => page.includes(t)));
  check("a experiência é calculada (N+ anos)", /[0-9]+[+] anos/.test(page));
  check("os trabalhos em destaque são projetos reais", await evaluate(`[...document.querySelectorAll('section[aria-label="Trabalhos em destaque"] a[href^="/projetos/"]')].length === 4`));
  check("as ferramentas do site aparecem", ["TanStack", "TypeScript", "Hono", "Cloudflare"].every((t) => page.includes(t)));
  check("a disponibilidade é a do autor: freelancer, PJ e afins", page.includes("Disponível para trabalhos freelancer, PJ e afins") && !page.includes("[TIPO DE TRABALHO]"));
  check("não há mais 'Responde em' nem prazo de resposta, nem placeholder sobrando", !page.includes("Responde em") && !page.includes("PRAZO") && !page.includes("resposta chega por e-mail em até") && (await evaluate(`document.querySelectorAll('[data-placeholder]').length`)) === 0);
  check("as bolinhas das ferramentas têm as cores do design", await evaluate(`(() => { const dots = [...document.querySelectorAll('section[aria-label="Ferramentas"] li > span[aria-hidden]')].map((d) => getComputedStyle(d).backgroundColor); return dots.slice(0, 2).join() === 'rgb(74, 222, 128),rgb(125, 211, 252)' && dots.includes('rgb(251, 191, 36)') && dots.includes('rgb(210, 168, 255)') && new Set(dots).size === dots.length; })()`));
  check("o botão Currículo é um link real, com borda contínua (não tracejada)", await evaluate(`(() => { const a = [...document.querySelectorAll('footer a')].find((x) => x.textContent.includes('Currículo')); return a?.getAttribute('href') === '/curriculo' && getComputedStyle(a).borderStyle === 'solid'; })()`));
  check("o fundo de pontos está no painel principal", await evaluate(`(() => { const c = document.querySelector('main [data-testid=ambient] canvas'); return !!c && c.width > 0 && c.height > 0; })()`));
  check("os contatos levam aos endereços reais, com rel seguro", await evaluate(`(() => { const a = (t) => [...document.querySelectorAll('footer a')].find((x) => x.textContent.includes(t)); return a('GitHub')?.href === 'https://github.com/LeonardoSarmento' && a('LinkedIn')?.href === 'https://linkedin.com/in/leonardo-araujo-sarmento' && a('Instagram')?.href === 'https://instagram.com/leonardo.a.sarmento' && a('Gmail')?.href.startsWith('mailto:') && a('GitHub').rel.includes('noopener'); })()`));
  check("o avatar grande (128 px) está na página", await evaluate(`[...document.querySelectorAll('main article div')].some((d) => d.getBoundingClientRect().width === 128 && d.getBoundingClientRect().height === 128 && d.childElementCount > 0)`));
  check("a assinatura está presente", page.includes("Leonardo Sarmento"));
  check("o título da página é o da página inicial", (await evaluate(`document.title`)) === "Leonardo Sarmento · Desenvolvedor de Software");
  await shot("1-sobre-desktop");
  // The whole page, tall enough to show every block (the critique compares this one).
  await viewport(1360, 2500, false);
  await sleep(500);
  await shot("4-sobre-completa");
  await viewport(1280, 800, false);

  console.log("Navegação");
  check("a lateral tem a pasta Sobre, apontando para a página inicial (/) e ativa", (await evaluate(`[...document.querySelectorAll('a[href="/"][aria-label="Sobre"]')].some((a) => a.getAttribute("aria-current") === "page")`)));
  await evaluate(`[...document.querySelectorAll('main a, main button')].find((a) => a.textContent.trim() === 'Responder').click()`);
  await sleep(1200);
  check("Responder abre a mensagem sobre a própria página, sem sair dela", (await evaluate(`location.pathname`)) === "/" && (await evaluate(`!!document.querySelector('dialog[aria-label="Nova mensagem"][open]')`)));
  await evaluate(`document.querySelector('dialog[aria-label="Nova mensagem"] button[aria-label="Fechar"]').click()`);
  await sleep(400);
  await go("/posts", hasText("Wordle"));
  await evaluate(`document.querySelector('nav a[href="/"]').click()`);
  await sleep(1200);
  check("o link Sobre da lateral abre a página", (await evaluate(`location.pathname`)) === "/");

  console.log("Movimento");
  await go("/", hasText("Oi, eu sou o Leonardo"));
  check("só a entrada escalonada anima (animation-name definido)", await evaluate(`getComputedStyle(document.querySelector('article > *:nth-child(2)')).animationName !== 'none'`));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/", hasText("Oi, eu sou o Leonardo"));
  await sleep(700);
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("2-sobre-celular");
  await viewport(320, 640, true);
  await go("/", hasText("Oi, eu sou o Leonardo"));
  await sleep(700);
  check("sem rolagem horizontal a 320 px", await noHScroll());
  check("nenhum texto cortado a 320 px", await textFits());
  await shot("3-sobre-320px");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
  if (b.consoleErrors.length > 0) {
    console.log(b.consoleErrors.map((m) => m.slice(0, 600)));
  }
} finally {
  b?.close();
  await stack.stop();
}
