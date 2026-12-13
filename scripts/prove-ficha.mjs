#!/usr/bin/env node
// Proof for the project quick sheet (prototype 10), against the REAL local stack. Screenshots go to
// proof/ficha/; open each PNG before claiming "done".
//
//   node scripts/prove-ficha.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/ficha", name: "ficha" });
  const { text, go, shot, evaluate, viewport, noHScroll, send } = b;
  const sheet = `document.querySelector('[role=dialog]')`;
  const isOpen = () => evaluate(`!!${sheet} && ${sheet}.getBoundingClientRect().width > 0`);
  const search = () => evaluate(`location.search`);
  const esc = async () => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(700);
  };
  const openIt = async () => {
    await evaluate(`[...document.querySelectorAll('main a')].find((a) => a.textContent.trim() === 'Ficha do projeto').click()`);
    await sleep(900);
  };

  await viewport(1280, 800, false);
  await go("/projetos/data-table", hasText("DataTable"));
  check("a ficha começa fechada", !(await isOpen()));
  check("há o botão 'Ficha do projeto'", await evaluate(`[...document.querySelectorAll('main a')].some((a) => a.textContent.trim() === 'Ficha do projeto')`));
  await openIt();
  check("o botão abre a ficha", await isOpen());
  check("o estado vai para a URL (?ficha)", (await search()).includes("ficha"));
  const content = await evaluate(`${sheet}.innerText`);
  console.log("  ficha:", JSON.stringify(content.slice(0, 120)));
  check("mostra título e ano", content.includes("DataTable") && content.includes("Projeto · 2024"));
  check("mostra a stack", ["Router", "Table", "Component", "Template"].every((t) => content.includes(t)));
  check("a ficha só mostra o que o projeto informa: nada de texto de rascunho entre colchetes", !/\[[^\]]+\]/.test(content));
  check("nem resultados nem anexos inventados", !content.includes("Resultado") && !content.includes("Anexos") && !content.includes("tela-inicial.png") && !content.includes("fluxo.png"));
  check("traz o ano e a stack do projeto", /\bano\b/i.test(content) && /\bstack\b/i.test(content));
  check("a capa é a do projeto (uma imagem ou a capa desenhada), não um quadro vazio", await evaluate(`!!${sheet}.querySelector('img, [class*="aspect-"] svg, [class*="aspect-"] span')`));
  check("Demo e GitHub são links externos seguros", await evaluate(`[...${sheet}.querySelectorAll('a[href^="https://"]')].length === 2 && [...${sheet}.querySelectorAll('a[href^="https://"]')].every((a) => a.target === '_blank' && a.rel.includes('noopener'))`));
  check("a ficha tem 460 px de largura no desktop", (await evaluate(`Math.round(${sheet}.getBoundingClientRect().width)`)) === 460);
  await shot("1-ficha-desktop");

  console.log("Fechar");
  await esc();
  check("Esc fecha a ficha", !(await isOpen()));
  check("e tira o estado da URL", !(await search()).includes("ficha"));
  await openIt();
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 100, y: 400, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 100, y: 400, button: "left", clickCount: 1 });
  await sleep(700);
  check("clicar no fundo escuro fecha a ficha", !(await isOpen()));
  await openIt();
  await evaluate(`document.querySelector('[role=dialog] button')?.click()`);
  await sleep(700);
  check("o botão de fechar fecha a ficha", !(await isOpen()));
  await openIt();
  await evaluate(`history.back()`);
  await sleep(900);
  check("o botão Voltar do navegador fecha a ficha sem sair da página", !(await isOpen()) && (await evaluate(`location.pathname`)) === "/projetos/data-table");
  await openIt();
  await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find((a) => a.textContent.includes('Ler estudo de caso')).click()`);
  await sleep(900);
  check("'Ler estudo de caso' fecha a ficha e fica na leitura", !(await isOpen()) && (await evaluate(`location.pathname`)) === "/projetos/data-table");

  console.log("Histórico: uma única volta sai da página");
  await go("/projetos", hasText("DataTable"));
  await evaluate(`document.querySelector('a[href="/projetos/data-table"]').click()`);
  await sleep(1200);
  await openIt();
  await esc();
  check("depois de fechar com Esc, a ficha está fechada", !(await isOpen()) && !(await search()).includes("ficha"));
  await evaluate(`history.back()`);
  await sleep(1000);
  check("uma volta basta para sair do projeto (sem entrada duplicada)", (await evaluate(`location.pathname`)) === "/projetos");
  await evaluate(`document.querySelector('a[href="/projetos/data-table"]').click()`);
  await sleep(1200);
  await openIt();
  await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find((a) => a.textContent.includes('Ler estudo de caso')).click()`);
  await sleep(900);
  await evaluate(`history.back()`);
  await sleep(1000);
  check("depois de 'Ler estudo de caso', Voltar não reabre a ficha", (await evaluate(`location.pathname`)) === "/projetos" && !(await isOpen()));
  await evaluate(`document.querySelector('a[href="/projetos/data-table"]').click()`);
  await sleep(1200);
  await openIt();
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 100, y: 400, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 100, y: 400, button: "left", clickCount: 1 });
  await sleep(800);
  await evaluate(`history.back()`);
  await sleep(1000);
  check("fechar pelo fundo também não deixa entrada duplicada", (await evaluate(`location.pathname`)) === "/projetos");

  console.log("Abrir pelo endereço com ?ficha e fechar");
  await go("/projetos/data-table?ficha=true", hasText("DataTable"));
  await sleep(700);
  await esc();
  check("fechar quem chegou direto em ?ficha limpa a URL e mantém a página", !(await isOpen()) && !(await search()).includes("ficha") && (await evaluate(`location.pathname`)) === "/projetos/data-table");

  console.log("Endereço direto");
  await go("/projetos/data-table?ficha=true", hasText("DataTable"));
  await sleep(700);
  check("abrir o endereço com ?ficha já mostra a ficha", await isOpen());
  const html = await (await fetch(`${stack.webUrl}/projetos/data-table?ficha=true`)).text();
  check("o servidor já devolve a ficha aberta (SSR)", html.includes("Ficha rápida do projeto"));
  await go("/projetos/data-table?ficha=banana", hasText("DataTable"));
  check("valor estranho em ?ficha é ignorado", !(await isOpen()));
  await go("/projetos/nao-existe?ficha=true", hasText("Projeto não encontrado"));
  check("projeto inexistente continua dando 404, sem ficha", (await text()).includes("Projeto não encontrado") && !(await isOpen()));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/projetos/data-table", hasText("← Projetos"));
  await openIt();
  check("a ficha abre no celular", await isOpen());
  check("ocupa a largura da tela", (await evaluate(`Math.round(${sheet}.getBoundingClientRect().width)`)) === 390);
  check("os botões têm ao menos 36 px de altura", await evaluate(`[...${sheet}.querySelectorAll('a, button')].every((e) => e.getBoundingClientRect().height >= 36)`));
  check("sem rolagem horizontal", await noHScroll());
  await shot("2-ficha-celular");
  await esc();
  await viewport(320, 640, true);
  await go("/projetos/data-table?ficha=true", hasText("DataTable"));
  await sleep(700);
  check("a 320 px cabe sem rolagem horizontal", (await isOpen()) && (await noHScroll()) && (await evaluate(`${sheet}.getBoundingClientRect().right <= window.innerWidth`)));
  await shot("3-ficha-320px");

  console.log("  console:", b.consoleMessages.slice(0, 6), b.consoleErrors.slice(0, 3));
  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
