#!/usr/bin/env node
// Proof for the collapsed sidebar, against the REAL local stack (public pages only, no account): the
// rail has the shadcn tooltip beside each control (drawn in a portal, so the rail does not clip it),
// the next tooltip opens at once, the choice is kept between visits, and with no choice the rail
// follows the window (64 px below 1100 px, 272 px above). Screenshots go to proof/sidebar/; open each
// PNG before claiming "done".
//
//   node scripts/prove-sidebar.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/sidebar", name: "sidebar" });
  const { go, shot, evaluate, viewport, send } = b;
  const ASIDE = 'aside[aria-label="Barra lateral"]';
  const width = () => evaluate(`Math.round(document.querySelector('${ASIDE}').getBoundingClientRect().width)`);
  const hover = async (selector) => {
    const point = JSON.parse(await evaluate(`JSON.stringify((() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })())`));
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: point.x, y: point.y });
  };
  /** The tooltips that are on screen (the library keeps the hidden ones in the page). */
  const visibleTips = () => evaluate(`[...document.querySelectorAll('[role=tooltip]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => ({ text: e.innerText.trim(), left: Math.round(e.getBoundingClientRect().left) }))`);

  console.log("Sem escolha guardada: a barra segue a janela");
  await viewport(1360, 900, false);
  await go("/posts", hasText("Caixa de entrada"));
  check("em 1360 px a barra está aberta (272 px)", (await width()) === 272);
  await viewport(900, 800, false);
  await go("/posts", hasText("Caixa de entrada"));
  check("em 900 px a barra é o trilho (64 px)", (await width()) === 64);
  await shot("1-estreito-trilho");
  await viewport(1360, 900, false);
  await sleep(1200);
  check("voltando a 1360 px, sem escolha guardada, ela reabre", (await width()) === 272);

  console.log("Trilho com dicas");
  await evaluate(`localStorage.setItem('sidebar:collapsed', '1')`);
  await go("/posts", hasText("Caixa de entrada"));
  check("a escolha guardada recolhe a barra (64 px)", (await width()) === 64);
  check("o trilho não rola nem corta o texto (sem rolagem horizontal)", await evaluate(`(() => { const a = document.querySelector('${ASIDE}'); return a.scrollWidth <= a.clientWidth; })()`));
  await hover(`${ASIDE} a[aria-label="Projetos"]`);
  await sleep(900);
  const first = await visibleTips();
  check("a dica de “Projetos” aparece ao lado do trilho", first.length === 1 && first[0].text === "Projetos" && first[0].left >= 64);
  await shot("2-dica-projetos");
  await hover(`${ASIDE} a[aria-label="Contato"]`);
  await sleep(220);
  const second = await visibleTips();
  check("a seguinte abre na hora (sem esperar o atraso)", second.length === 1 && second[0].text === "Contato");
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 700, y: 450 });
  await sleep(500);
  check("ao tirar o mouse a dica some", (await visibleTips()).length === 0);

  console.log("Teclado e escolha");
  // A real Tab key (the focus ring and the tip follow the keyboard, not a script's focus() call).
  await evaluate(`document.querySelector('${ASIDE} a[aria-label="Posts"]').focus()`);
  await b.press("Tab");
  await sleep(900);
  check("o foco do teclado também abre a dica", (await visibleTips()).some((tip) => tip.text === "Projetos"));
  await evaluate(`document.querySelector('${ASIDE} button[aria-label="Expandir barra lateral"]').click()`);
  await sleep(400);
  check("expandir abre a barra e guarda a escolha", (await width()) === 272 && (await evaluate(`localStorage.getItem('sidebar:collapsed')`)) === "0");
  await go("/posts", hasText("Caixa de entrada"));
  check("a escolha vale na visita seguinte", (await width()) === 272);

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
