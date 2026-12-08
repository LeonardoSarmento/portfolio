#!/usr/bin/env node
// Proof for the reading features (H7 copy a code block, H10 table of contents and reading time),
// against the REAL local stack: posts come from the local D1 through the API, nothing is mocked.
// The clipboard is read back from the browser itself. Screenshots go to proof/leitura/; open each
// PNG before claiming "done".
//
//   node scripts/prove-leitura.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const BACK = `() => !!document.querySelector('a[aria-label="Voltar para a caixa de entrada"]')`;
const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (${stack.seeded} post(s) semeados)`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/leitura", name: "leitura" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits } = b;
  // The page only lets a click write to the clipboard in a secure context with permission.
  await b.send("Browser.grantPermissions", { origin: new URL(stack.webUrl).origin, permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });

  await b.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await viewport(1280, 800, false);
  console.log("Tempo de leitura");
  await go("/posts/configurando-i18n", hasText("Configurando"));
  const minutes = await evaluate(`document.querySelector('[data-testid=reading-time]')?.innerText`);
  console.log("  tempo mostrado:", minutes);
  check("o cabeçalho mostra 'N min de leitura'", /\d+ min de leitura/.test(minutes ?? ""));
  const long = Number.parseInt(/(\d+) min/.exec(minutes)[1], 10);
  await go("/posts/por-que-tanstack", hasText("Por que escolhi"));
  const short = Number.parseInt(/(\d+) min/.exec(await evaluate(`document.querySelector('[data-testid=reading-time]').innerText`))[1], 10);
  check("um post longo leva mais tempo que um curto", long > short && short >= 1);

  console.log("Sumário");
  await go("/posts/configurando-i18n", hasText("Configurando"));
  const links = await evaluate(`[...document.querySelectorAll('aside[aria-label="Neste e-mail"] a[href^="#"]')].map((a) => a.getAttribute('href'))`);
  console.log("  itens do sumário:", links.length);
  check("o post longo tem sumário com vários itens", links.length >= 5);
  check("cada item aponta para um título que existe", await evaluate(`[...document.querySelectorAll('aside[aria-label="Neste e-mail"] a[href^="#"]')].every((a) => document.getElementById(a.getAttribute('href').slice(1)))`));
  check("um post com muitas subseções lista só as seções (h2)", await evaluate(`document.querySelectorAll('aside[aria-label="Neste e-mail"] a[href^="#"]').length === document.querySelectorAll('main h2').length`));
  await shot("1-sumario-desktop");
  const target = links[Math.floor(links.length / 2)].slice(1);
  await evaluate(`document.querySelector('aside[aria-label="Neste e-mail"] a[href^="#"][href="#${target}"]').click()`);
  await sleep(600);
  check("clicar num item leva ao título (hash e posição)", (await evaluate(`location.hash`)) === `#${target}` && (await evaluate(`(() => { const t = document.getElementById(${JSON.stringify(target)}).getBoundingClientRect().top; return t > 0 && t < 400; })()`)));
  await shot("2-sumario-salto");
  await go("/posts/por-que-tanstack", hasText("Por que escolhi"));
  check("um post sem seções não mostra sumário", (await evaluate(`!!document.querySelector('aside[aria-label="Neste e-mail"] a[href^="#"]')`)) === false);

  console.log("Copiar código");
  await go("/posts/wordle", hasText("Wordle"));
  check("todo bloco de código tem botão de copiar", await evaluate(`(() => { const blocks = document.querySelectorAll('[data-testid=code-block]'); return blocks.length > 0 && [...blocks].every((x) => x.querySelector('button[aria-label="Copiar código"]')); })()`));
  await evaluate(`document.querySelector('[data-testid=code-block]').scrollIntoView({ block: 'center' })`);
  await sleep(300);
  await evaluate(`navigator.clipboard.writeText('antes')`);
  const expected = await evaluate(`document.querySelector('[data-testid=code-block] pre').textContent`);
  await evaluate(`document.querySelector('[data-testid=code-block] button').focus()`);
  await shot("3-copiar-foco");
  await evaluate(`document.querySelector('[data-testid=code-block] button').click()`);
  await sleep(300);
  console.log("  botão diz:", await evaluate(`document.querySelector('[data-testid=code-block] button').innerText`));
  check("o botão passa a dizer 'Copiado'", await evaluate(`document.querySelector('[data-testid=code-block] button').innerText.includes('Copiado')`));
  const clip = (await evaluate(`navigator.clipboard.readText()`)).replaceAll("\r\n", "\n"); // Windows clipboards store CRLF
  console.log("  copiado:", JSON.stringify(clip.slice(0, 60)), clip.length, "esperado:", JSON.stringify(expected.slice(0, 60)), expected.length);
  check("a área de transferência tem exatamente o código do bloco", clip === expected && clip.length > 20);
  check("sem marcação do realce no que foi copiado", !/<span|<\/|class=/.test(clip) || /<span|<\/|class=/.test(expected));
  await shot("4-copiado");
  await sleep(2300);
  check("depois de dois segundos volta a 'Copiar'", await evaluate(`document.querySelector('[data-testid=code-block] button').innerText.includes('Copiar')`));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/posts/configurando-i18n", BACK);
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  check("o botão de copiar está visível sem passar o mouse", await evaluate(`(() => { const x = document.querySelector('[data-testid=code-block] button'); return !!x && x.offsetParent !== null && Number(getComputedStyle(x).opacity) >= 0.6; })()`));
  await shot("5-leitura-celular");
  await evaluate(`document.querySelector('[data-testid=code-block]').scrollIntoView({ block: 'center' })`);
  await sleep(300);
  await shot("6-codigo-celular");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
