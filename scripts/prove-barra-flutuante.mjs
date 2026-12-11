#!/usr/bin/env node
// Proof for the floating selection bar of the editor (prototype board 03), against the REAL local
// stack: it shows over a selection, keeps the selection when clicked with a real mouse, applies
// bold / italic / link, and is absent without a selection, in Markdown and Prévia, and on the phone.
// The author account is created through the real sign-up route during a bootstrap window and
// removed afterwards. Nothing is mocked. Screenshots go to proof/barra-flutuante/; open each PNG.
//
//   node scripts/prove-barra-flutuante.mjs      (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);
let author;
let b;
try {
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/barra-flutuante", name: "barra-flutuante" });
  const { go, shot, evaluate, viewport, fill, clickText, waitFor, insertText, press, send } = b;
  await viewport(1280, 900, false);
  check("o autor entra pela tela", await loginThroughTheScreen(b, author));

  const BAR = `[aria-label="Formatação da seleção"]`;
  const visible = (selector) =>
    evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) { return false; } const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; })()`);
  const rect = (selector) =>
    evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) { return null; } const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  // A real mouse click (press and release), so the browser's focus rules apply as for a person.
  const realClick = async (selector) => {
    const r = await rect(selector);
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  };
  const selectWord = (word) =>
    evaluate(`(() => {
      const root = document.getElementById('body');
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const at = node.textContent.indexOf(${JSON.stringify(word)});
        if (at >= 0) {
          const range = document.createRange();
          range.setStart(node, at);
          range.setEnd(node, at + ${word.length});
          const selection = getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          return selection.toString();
        }
      }
      return null;
    })()`);
  const selected = () => evaluate(`getSelection().toString()`);
  const markdownOf = async () => {
    await clickText("Markdown");
    await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
    const value = await evaluate(`document.getElementById('body').value`);
    await clickText("Editar");
    await waitFor(`document.getElementById('body')?.tagName !== 'TEXTAREA' && !!document.querySelector('[role=toolbar]')`);
    return value;
  };

  console.log("Desktop: aparece sobre a seleção");
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  await fill("subject", "Barra flutuante");
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("Um texto de exemplo para selecionar");
  await sleep(400);
  check("sem seleção, a barra flutuante não aparece", !(await visible(BAR)));
  check("a seleção devolve a palavra", (await selectWord("exemplo")) === "exemplo");
  check("com texto selecionado, a barra aparece", await waitFor(`!!document.querySelector('${BAR}') && document.querySelector('${BAR}').getBoundingClientRect().width > 0`));
  await sleep(300);
  const bar = await rect(BAR);
  const sel = await evaluate(`(() => { const r = getSelection().getRangeAt(0).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  check("a barra fica acima da seleção, sem cobri-la", bar.y + bar.h <= sel.y + 2);
  check("a barra fica alinhada com a seleção na horizontal", bar.x < sel.x + sel.w && bar.x + bar.w > sel.x);
  check("os cinco controles têm nome", await evaluate(`["Negrito","Itálico","Tachado","Código em linha","Link"].every((n) => !!document.querySelector('${BAR} [aria-label="'+n+'"]'))`));
  await shot("1-barra-sobre-a-selecao");

  console.log("Desktop: clicar não rouba a seleção");
  await realClick(`${BAR} [aria-label="Negrito"]`);
  await sleep(300);
  check("depois de clicar em Negrito a seleção continua a mesma", (await selected()) === "exemplo");
  check("Negrito fica pressionado na barra flutuante", (await evaluate(`document.querySelector('${BAR} [aria-label=Negrito]').getAttribute('aria-pressed')`)) === "true");
  check("a barra continua visível", await visible(BAR));
  await realClick(`${BAR} [aria-label="Itálico"]`);
  await sleep(300);
  check("Itálico também fica pressionado", (await evaluate(`document.querySelector('${BAR} [aria-label=Itálico]').getAttribute('aria-pressed')`)) === "true");
  await shot("2-negrito-e-italico");

  console.log("Desktop: link");
  await realClick(`${BAR} [aria-label="Link"]`);
  await waitFor(`!!document.querySelector('${BAR} [aria-label="Endereço do link"], [aria-label="Endereço do link"]')`);
  check("Link abre o campo de endereço", await visible(`[aria-label="Endereço do link"]`));
  await insertText("javascript:alert(1)");
  await press("Enter");
  await sleep(300);
  check("um endereço perigoso é recusado com aviso", await evaluate(`!!document.querySelector('[role=alert]') && !/javascript:/.test(document.getElementById('body').innerHTML)`));
  await shot("3-link-recusado");
  await evaluate(`(() => { const i = document.querySelector('[aria-label="Endereço do link"]'); i.focus(); i.select(); })()`);
  await insertText("https://example.com/");
  await press("Enter");
  await sleep(500);
  check("um endereço seguro vira link no texto", await evaluate(`!!document.querySelector('#body a[href="https://example.com/"]')`));

  console.log("Desktop: o que sai no Markdown");
  const md = await markdownOf();
  check("o Markdown guarda negrito, itálico e o link", /\[.*exemplo.*\]\(https:\/\/example\.com\/\)/.test(md) && md.includes("**") && /[*_]/.test(md));
  console.log(`  Markdown: ${JSON.stringify(md)}`);

  console.log("Desktop: some quando deve");
  await selectWord("texto");
  await waitFor(`!!document.querySelector('${BAR}') && document.querySelector('${BAR}').getBoundingClientRect().width > 0`);
  await evaluate(`getSelection().collapseToEnd()`);
  await sleep(500);
  check("com a seleção vazia a barra some", !(await visible(BAR)));
  await selectWord("selecionar");
  await waitFor(`!!document.querySelector('${BAR}') && document.querySelector('${BAR}').getBoundingClientRect().width > 0`);
  await evaluate(`document.querySelector('input[name=subject], #subject').focus()`);
  await sleep(500);
  check("quando o foco sai do editor a barra some", !(await visible(BAR)));
  await selectWord("texto");
  await evaluate(`document.getElementById('body').focus()`);
  await waitFor(`!!document.querySelector('${BAR}') && document.querySelector('${BAR}').getBoundingClientRect().width > 0`);
  await clickText("Markdown");
  await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
  await evaluate(`(() => { const t = document.getElementById('body'); t.focus(); t.setSelectionRange(0, 5); })()`);
  await sleep(500);
  check("no modo Markdown não há barra flutuante", !(await visible(BAR)));
  await clickText("Prévia");
  await sleep(500);
  check("na Prévia não há barra flutuante", !(await visible(BAR)));
  await clickText("Editar");
  await waitFor(`!!document.querySelector('[role=toolbar]')`);

  console.log("Celular: não aparece (a barra de baixo faz esse papel)");
  await viewport(390, 844, true);
  await go("/escrever", hasText("Rascunho"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("Texto no celular para selecionar");
  await selectWord("celular");
  await sleep(700);
  check("no celular a barra flutuante não aparece", !(await visible(BAR)));
  await shot("4-celular-sem-barra-flutuante");
  check("sem rolagem horizontal no celular", await b.noHScroll());
  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((m) => /hydrat|did not match|invalid|empty string was passed/i.test(m)));
  check("sem exceções não tratadas no console", b.consoleErrors.filter((e) => !/Receiving end does not exist/.test(e)).length === 0);
} finally {
  b?.close();
  removeAuthor(author);
  await stack.stop();
}
