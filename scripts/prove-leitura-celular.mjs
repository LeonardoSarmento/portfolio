#!/usr/bin/env node
// Proof for boards 45-47 (phone reading: progress bar, contents sheet, text settings, share sheet)
// against the REAL local stack. Captures go to proof/leitura-celular/; open each PNG.
//
//   node scripts/prove-leitura-celular.mjs   (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/leitura-celular", name: "leitura-celular" });
  const { go, shot, evaluate, viewport, noHScroll } = b;
  const click = (sel, label) => evaluate(`[...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => ${label ? `e.textContent.trim().includes(${JSON.stringify(label)})` : "true"} && e.getBoundingClientRect().width > 0)?.click()`);
  const open = (name) => evaluate(`document.querySelector('dialog[aria-label="${name}"]')?.open === true`);

  await viewport(390, 844, true);
  await go("/posts/wordle", hasText("Wordle"));
  await evaluate(`localStorage.removeItem('reader-prefs')`);
  await go("/posts/wordle", hasText("Wordle"));
  await sleep(900);

  console.log("45 · progresso e sumário");
  check("a barra de progresso começa vazia", (await evaluate(`Math.round(parseFloat(document.querySelector('main [class*="bg-signal"][style]').style.width))`)) === 0);
  await evaluate(`(() => { const m = document.querySelector('main'); m.scrollTop = (m.scrollHeight - m.clientHeight) * 0.4; })()`);
  await sleep(500);
  const pct = await evaluate(`Math.round(parseFloat(document.querySelector('main [class*="bg-signal"][style]').style.width))`);
  check(`a barra acompanha a rolagem (${pct}%)`, pct >= 30 && pct <= 50);
  check("o cabeçalho tem título e Aa", await evaluate(`!!document.querySelector('a[aria-label="Abrir o sumário"]') && !!document.querySelector('a[aria-label="Ajustar texto"]')`));
  await shot("45a-leitura-progresso");
  await click('a[aria-label="Abrir o sumário"]');
  await sleep(900);
  check("tocar no título abre o sumário", await open("Neste post"));
  check("o sumário lista as seções numeradas", await evaluate(`document.querySelectorAll('nav[aria-label="Sumário"] button').length >= 2`));
  check("mostra o avanço", await evaluate(`document.querySelector('dialog[aria-label="Neste post"]').innerText.includes('Você está em') && document.querySelector('dialog[aria-label="Neste post"]').innerText.includes('faltam')`));
  await shot("45-sumario");
  const before = await evaluate(`document.querySelector('main').scrollTop`);
  await evaluate(`document.querySelectorAll('nav[aria-label="Sumário"] button')[0].click()`);
  await sleep(1200);
  check("escolher uma seção fecha o sumário e rola até ela", !(await open("Neste post")) && (await evaluate(`document.querySelector('main').scrollTop`)) !== before);
  check("o título da seção fica abaixo do cabeçalho fixo", await evaluate(`(() => { const h = document.querySelector('main h2'); const bar = document.querySelector('main header'); return h.getBoundingClientRect().top >= bar.getBoundingClientRect().bottom - 1; })()`));

  console.log("46 · ajustar texto");
  const fontBefore = await evaluate(`getComputedStyle(document.querySelector('.inbox-prose')).fontSize`);
  await click('a[aria-label="Ajustar texto"]');
  await sleep(900);
  check("Aa abre Ajustar texto", await open("Ajustar texto"));
  await evaluate(`(() => { const r = document.querySelector('input[type=range]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, '19'); r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await click('button', "Sem serifa");
  await click('button', "Amplo");
  await sleep(400);
  await shot("46-ajustar-texto");
  await click('button', "Pronto");
  await sleep(700);
  const fontAfter = await evaluate(`getComputedStyle(document.querySelector('.inbox-prose')).fontSize`);
  check(`o tamanho do texto muda (${fontBefore} → ${fontAfter})`, fontBefore === "15px" && fontAfter === "19px");
  check("a fonte e o espaçamento mudam", await evaluate(`(() => { const s = getComputedStyle(document.querySelector('.inbox-prose')); return !s.fontFamily.includes('Merriweather') && parseFloat(s.lineHeight) / parseFloat(s.fontSize) > 1.9; })()`));
  await go("/posts/wordle", hasText("Wordle"));
  await sleep(700);
  check("a escolha continua depois de recarregar", (await evaluate(`getComputedStyle(document.querySelector('.inbox-prose')).fontSize`)) === "19px");
  await evaluate(`localStorage.removeItem('reader-prefs')`);

  console.log("47 · compartilhar");
  await click('a[aria-label="Mais ações"]');
  await sleep(900);
  check("os três pontos abrem as ações", await open("Ações do post"));
  await shot("47a-acoes");
  await click('dialog[aria-label="Ações do post"] button', "Compartilhar");
  await sleep(900);
  console.log(await evaluate(`location.href`));
  check("Compartilhar abre a folha de compartilhar", await open("Compartilhar") && !(await open("Ações do post")));
  check("mostra o endereço do post", await evaluate(`document.querySelector('dialog[aria-label="Compartilhar"]').innerText.includes('/posts/wordle')`));
  await shot("47-compartilhar");
  check("sem rolagem horizontal", await noHScroll());
  await click('dialog[aria-label="Compartilhar"] button', "Cancelar");
  await sleep(600);
  check("Cancelar fecha a folha", !(await open("Compartilhar")));
  console.log(b.consoleErrors.join(" | "), b.consoleMessages.join(" | ").slice(0, 1500));
  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop?.();
}
