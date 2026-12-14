#!/usr/bin/env node
// Proof for the sidebar and drawer library (board 01 "Vistas", "Temas", "Continuar lendo"; board 16)
// against the REAL local stack: Favoritos and Ler depois filter the inbox and survive a reload, Não lidas
// follows what was opened, and "Continuar lendo" appears after scrolling a post and takes you back to it.
// Captures go to proof/vistas/; open each PNG before claiming "done".
//
//   node scripts/prove-vistas.mjs          (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/vistas", name: "vistas" });
  const { go, shot, evaluate, viewport } = b;
  const rows = `[...document.querySelectorAll('section[aria-label="Lista de posts"] a[href^="/posts/"]')].filter((a) => a.offsetParent)`;
  const SIDE = "aside[aria-label='Barra lateral']";
  const vista = (label) => `[...document.querySelectorAll("${SIDE} nav[aria-label=Vistas] a")].find((a) => a.getAttribute('aria-label') === ${JSON.stringify(label)})`;
  const count = (label) => evaluate(`(${vista(label)})?.getAttribute('data-count') ?? ''`);

  await viewport(1360, 1000, false);
  console.log("Sidebar");
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(700);
  check("a sidebar tem as três vistas", (await evaluate(`[...document.querySelectorAll("aside[aria-label='Barra lateral'] nav[aria-label=Vistas] a")].map((a) => a.getAttribute('aria-label')).join('|')`)) === "Não lidas|Favoritos|Ler depois|Arquivadas");
  check("e os temas como #texto, sem bolinha", await evaluate(`(() => { const t = document.querySelector("aside[aria-label='Barra lateral'] nav[aria-label=Temas]"); return !!t && t.innerText.includes('#') && !t.querySelector('span[style*=background]'); })()`));
  check("não há “Continuar lendo” antes de ler", !(await evaluate(`!!document.querySelector("aside[aria-label='Barra lateral'] a[aria-label^='Continuar lendo']")`)));
  const total = (await evaluate(`${rows}.length`));
  const unreadBefore = Number(await count("Não lidas"));
  check("Não lidas conta os posts ainda não abertos", unreadBefore > 0 && unreadBefore <= total);
  await shot("1-sidebar-desktop");

  console.log("Favoritar e Ler depois");
  await go("/posts/wordle", hasText("Wordle"));
  await sleep(900);
  await evaluate(`document.querySelector('button[aria-label="Favoritar"]').click()`);
  await evaluate(`document.querySelector('button[aria-label="Ler depois"]').click()`);
  await sleep(400);
  check("Favoritos passa a contar 1", (await count("Favoritos")) === "1");
  check("Não lidas diminuiu (o post foi aberto)", Number(await count("Não lidas")) === unreadBefore - 1);

  await evaluate(`${vista("Favoritos")}.click()`);
  await sleep(900);
  check("Favoritos filtra a lista pelo URL ?vista=favoritos", (await evaluate(`location.search`)).includes("vista=favoritos"));
  check("só o post favoritado aparece", (await evaluate(`${rows}.length`)) === 1 && (await evaluate(`${rows}[0].href.includes('wordle')`)));
  check("a vista atual fica marcada na sidebar", await evaluate(`${vista("Favoritos")}.getAttribute('aria-current') === 'page'`));
  await shot("2-favoritos");
  await evaluate(`${vista("Ler depois")}.click()`);
  await sleep(900);
  check("Ler depois mostra o mesmo post", (await evaluate(`${rows}.length`)) === 1 && (await evaluate(`${rows}[0].href.includes('wordle')`)));
  await evaluate(`${vista("Não lidas")}.click()`);
  await sleep(900);
  check("Não lidas não inclui o post já aberto", !(await evaluate(`${rows}.some((a) => a.href.includes('wordle'))`)));

  console.log("Persistência");
  await go("/posts?vista=favoritos", hasText("Wordle"));
  await sleep(900);
  check("depois de recarregar, o favorito continua", (await count("Favoritos")) === "1" && (await evaluate(`${rows}.length`)) === 1);
  check("sem erros de hidratação ao recarregar com favoritos salvos", !b.consoleErrors.some((m) => /hydrat/i.test(m)));

  console.log("Arquivadas");
  await go("/posts/wordle", hasText("Wordle"));
  await sleep(900);
  await evaluate(`document.querySelector('button[aria-label="Arquivar"]').click()`);
  await sleep(900);
  check("arquivar leva de volta à lista", (await evaluate(`location.pathname`)) === "/posts");
  check("o post arquivado sai da lista principal", !(await evaluate(`${rows}.some((a) => a.href.includes('wordle'))`)));
  check("Arquivadas passa a contar 1", (await count("Arquivadas")) === "1");
  await evaluate(`${vista("Arquivadas")}.click()`);
  await sleep(900);
  check("a vista Arquivadas mostra só o post arquivado", (await evaluate(`location.search`)).includes("vista=arquivadas") && (await evaluate(`${rows}.length`)) === 1 && (await evaluate(`${rows}[0].href.includes('wordle')`)));
  await shot("2b-arquivadas");
  await go("/posts?vista=arquivadas", hasText("Wordle"));
  await sleep(900);
  check("depois de recarregar, o arquivado continua (fica no aparelho)", (await count("Arquivadas")) === "1" && (await evaluate(`${rows}.length`)) === 1);
  check("sem erros de hidratação com arquivados salvos", !b.consoleErrors.some((m) => /hydrat/i.test(m)));
  await go("/posts/wordle", hasText("Wordle"));
  await sleep(900);
  await shot("2c-desarquivar-no-leitor");
  await evaluate(`document.querySelector('button[aria-label="Desarquivar"]').click()`);
  await sleep(700);
  check("desarquivar devolve o post à lista", !["1"].includes(await count("Arquivadas")));
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(800);
  check("e ele volta à caixa de entrada", await evaluate(`${rows}.some((a) => a.href.includes('wordle'))`));

  console.log("Continuar lendo");
  await go("/posts/configurando-i18n", hasText("Configurando"));
  await sleep(900);
  await evaluate(`(() => { const m = document.querySelector('main'); m.scrollTop = (m.scrollHeight - m.clientHeight) * 0.4; })()`);
  await sleep(900);
  check("o cartão aparece com o título do post", await evaluate(`(() => { const title = document.querySelector('article h1, main h1')?.innerText ?? ''; const card = document.querySelector("aside[aria-label='Barra lateral'] a[aria-label^='Continuar lendo']"); return title.length > 3 && !!card && card.innerText.includes(title.slice(0, 12)); })()`));
  check("mostra quanto falta", await evaluate(`/Faltam [0-9]+ min/.test(document.querySelector("aside[aria-label='Barra lateral'] a[aria-label^='Continuar lendo']")?.innerText ?? '')`));
  await shot("3-continuar-lendo");
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(800);
  check("o cartão continua em outra tela e depois de recarregar", await evaluate(`!!document.querySelector("aside[aria-label='Barra lateral'] a[aria-label^='Continuar lendo']")`));
  await evaluate(`document.querySelector("aside[aria-label='Barra lateral'] a[aria-label^='Continuar lendo']").click()`);
  await sleep(1200);
  check("e leva de volta ao post", (await evaluate(`location.pathname`)).includes("configurando-i18n"));

  console.log("Gaveta no celular");
  await viewport(390, 844, true);
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(700);
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"]').click()`);
  await sleep(900);
  const drawer = `document.querySelector('[role=dialog][aria-label=Menu]')`;
  check("a gaveta tem Vistas, Temas e Continuar lendo", await evaluate(`(() => { const d = ${drawer}; return !!d.querySelector('nav[aria-label=Vistas]') && !!d.querySelector('nav[aria-label=Temas]') && !!d.querySelector('a[aria-label^="Continuar lendo"]'); })()`));
  await shot("4-gaveta-celular");
  await evaluate(`${drawer}.querySelector('nav[aria-label=Vistas] a[href*="favoritos"]').click()`);
  await sleep(1000);
  await b.waitFor(`!${drawer}`).catch(() => undefined); // the drawer is gone once its exit transition ends
  check("tocar em Favoritos fecha a gaveta e filtra a lista", !(await evaluate(`!!${drawer}`)) && (await evaluate(`location.search`)).includes("vista=favoritos"));

  check("sem exceções no console", b.consoleErrors.length === 0);
  if (b.consoleErrors.length) {
    console.log(b.consoleErrors);
    console.log(b.consoleMessages.filter((m) => /hydrat/i.test(m)).slice(0, 1).join("\n").slice(0, 3000));
  }
} finally {
  b?.close();
  await stack.stop?.();
}
