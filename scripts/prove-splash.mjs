#!/usr/bin/env node
// Proof for the front page and the welcome envelope, against the REAL local stack:
// "/" is the About; the first visit opens on a closed e-mail, opening it lets the portfolio come out
// of it; it shows once per device; a link straight to a post skips it; Esc and "Pular" skip it;
// with "reduce motion" there is no animation. Screenshots go to proof/splash/; open each PNG before
// claiming "done".
//
//   node scripts/prove-splash.mjs           (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
const open = [];
const fresh = async (name) => {
  const b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/splash", name, splash: true });
  open.push(b);
  return b;
};
try {
  console.log("A página inicial é o Sobre");
  const plain = await (await fetch(`${stack.webUrl}/`)).text();
  check("o HTML de / já traz o Sobre (apresentação do autor)", plain.includes("Oi, eu sou o Leonardo") && plain.includes("Disponível para"));
  check("o envelope já está no HTML, escondido até o script do <head> marcar a primeira visita", plain.includes('id="splash"') && plain.includes("seen:splash"));
  const old = await fetch(`${stack.webUrl}/sobre`, { redirect: "manual" });
  check("/sobre redireciona para / (links antigos continuam valendo)", old.status >= 300 && old.status < 400 && new URL(old.headers.get("location"), stack.webUrl).pathname === "/");

  console.log("Primeira visita: o envelope");
  let b = await fresh("splash1");
  await b.viewport(1280, 800, false);
  await b.go("/", () => true);
  await sleep(900);
  check("a primeira visita abre no envelope fechado, em tela cheia", await b.evaluate(`(() => { const s = document.getElementById('splash'); const r = s.getBoundingClientRect(); return getComputedStyle(s).display !== 'none' && s.dataset.phase === 'closed' && r.width >= innerWidth && r.height >= innerHeight && s.getAttribute('role') === 'dialog'; })()`));
  check("o foco já está em 'Abrir a mensagem'", await b.evaluate(`document.activeElement?.id === 'splash-open'`));
  check("a página atrás fica fora de alcance (inert) enquanto o envelope está aberto", await b.evaluate(`[...document.body.children].filter((e) => e.id !== 'splash' && e.tagName !== 'SCRIPT').every((e) => e.inert)`));
  await b.shot("1-envelope-fechado");
  await b.evaluate(`document.getElementById('splash-open').click()`);
  await sleep(600);
  check("ao abrir, a aba levanta e a carta sobe", await b.evaluate(`document.getElementById('splash').dataset.phase === 'opening'`));
  await b.shot("2-abrindo");
  await sleep(750);
  check("depois a carta cresce até virar a página", await b.evaluate(`document.getElementById('splash').dataset.phase === 'emerging'`));
  await b.shot("3-carta-crescendo");
  await sleep(1600);
  check("no fim o envelope sai do DOM e o Sobre está ali, sem inert", await b.evaluate(`!document.getElementById('splash') && document.body.innerText.includes('Oi, eu sou o Leonardo') && [...document.body.children].every((e) => !e.inert)`));
  check("a página inicial mostra o Sobre dentro do shell (barra lateral, 'Sobre' ativo)", await b.evaluate(`[...document.querySelectorAll('nav a[aria-current=page]')].some((a) => a.getAttribute('aria-label') === 'Sobre')`));
  await b.shot("4-portfolio");
  check("marcou como visto", (await b.evaluate(`localStorage.getItem('seen:splash')`)) === "1");
  await b.go("/", hasText("Oi, eu sou o Leonardo"));
  check("ao voltar, sem envelope", await b.evaluate(`!document.documentElement.dataset.splash && !document.getElementById('splash')`));
  check("sem avisos de hidratação nem exceções no console", !b.consoleMessages.some((m) => /hydrat|did not match/i.test(m)) && b.consoleErrors.length === 0);

  console.log("Pular, Esc e link direto");
  b = await fresh("splash2");
  await b.viewport(1280, 800, false);
  await b.go("/", () => true);
  await sleep(600);
  await b.evaluate(`[...document.querySelectorAll('#splash button')].find((x) => x.innerText.trim() === 'Pular').click()`);
  await sleep(700);
  check("'Pular' fecha o envelope e marca como visto", await b.evaluate(`!document.getElementById('splash') && localStorage.getItem('seen:splash') === '1'`));
  b = await fresh("splash3");
  await b.viewport(1280, 800, false);
  await b.go("/", () => true);
  await sleep(600);
  await b.press("Escape");
  await sleep(700);
  check("Esc também fecha", await b.evaluate(`!document.getElementById('splash')`));
  b = await fresh("splash4");
  await b.viewport(1280, 800, false);
  await b.go("/posts/wordle", hasText("Wordle"));
  check("um link direto para um post não abre o envelope", await b.evaluate(`!document.documentElement.dataset.splash && getComputedStyle(document.getElementById('splash') ?? document.body).display !== 'flex'`));

  console.log("Movimento reduzido");
  b = await fresh("splash5");
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await b.viewport(1280, 800, false);
  await b.go("/", () => true);
  await sleep(600);
  await b.evaluate(`document.getElementById('splash-open').click()`);
  await sleep(700);
  check("com 'reduzir movimento', abrir só some com um fade (sem fases de animação)", await b.evaluate(`!document.getElementById('splash') && document.body.innerText.includes('Oi, eu sou o Leonardo')`));

  console.log("Celular");
  b = await fresh("splash6");
  await b.viewport(390, 844, true);
  await b.go("/", () => true);
  await sleep(900);
  check("no celular o envelope cabe, sem rolagem", await b.evaluate(`(() => { const r = document.querySelector('#splash .sp-stage').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; })()`));
  await b.shot("5-envelope-celular");
  await b.evaluate(`document.getElementById('splash-open').click()`);
  await sleep(3000);
  check("e abre no celular até o Sobre", await b.evaluate(`!document.getElementById('splash') && document.body.innerText.includes('Oi, eu sou o Leonardo')`));
  await b.shot("6-portfolio-celular");
} finally {
  for (const b of open) {b.close();}
  await stack.stop();
}
