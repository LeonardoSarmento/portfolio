#!/usr/bin/env node
// Proof for boards 48-52 (first-visit tips, install steps, post 404, expired session, contact queued
// offline) against the REAL local stack. Captures go to proof/primeira-visita/; open each PNG.
//
//   node scripts/prove-primeira-visita.mjs     (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
authorEmail();
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
withD1((db) => db.exec("delete from message"));
const dialogOpen = (label) => `!!document.querySelector('dialog[aria-label="${label}"][open]')`;
let b;
let author;
try {
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/primeira-visita", name: "primeira-visita", firstVisit: true });
  const { go, shot, evaluate, viewport, send, text } = b;
  // The first-visit sheets open a moment after the person first touches the page (never over a page just drawn): move the pointer, then wait.
  const engage = async () => {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y: 120 });
    await sleep(2000);
  };
  const click = (label) => evaluate(`[...document.querySelectorAll('dialog[open] button')].find((x) => x.innerText.trim() === ${JSON.stringify(label)}).click()`);

  console.log("48 · dicas de gestos");
  await viewport(1280, 800, false);
  await go("/posts", hasText("Caixa de entrada"));
  await sleep(500);
  check("no desktop as dicas não aparecem", !(await evaluate(dialogOpen("Dicas"))));
  await viewport(390, 844, true);
  await go("/posts", hasText("Caixa de entrada"));
  await engage();
  check("na primeira visita no celular as dicas abrem", await evaluate(dialogOpen("Dicas")));
  check("mostram as três dicas", await evaluate(`['Deslize para a esquerda','Puxe a lista para baixo','Toque no título ao ler'].every((t) => document.querySelector('dialog[open]').innerText.includes(t))`));
  await shot("48-dicas");
  await click("Entendi");
  await sleep(300);
  check("Entendi fecha as dicas", !(await evaluate(dialogOpen("Dicas"))));
  await go("/posts", hasText("Caixa de entrada"));
  await engage();
  check("e elas não voltam na visita seguinte", !(await evaluate(dialogOpen("Dicas"))));

  console.log("49 · instalar como app");
  check("fora do iPhone o passo a passo de instalar não aparece", !(await evaluate(dialogOpen("Instale no seu celular"))));
  await send("Emulation.setUserAgentOverride", { userAgent: IPHONE });
  await go("/posts", hasText("Caixa de entrada"));
  await engage();
  check("no iPhone, depois das dicas, abre o passo a passo", await evaluate(dialogOpen("Instale no seu celular")));
  await shot("49-instalar");
  await click("Agora não");
  await sleep(300);
  await go("/posts", hasText("Caixa de entrada"));
  await engage();
  check("Agora não fecha e não volta", !(await evaluate(dialogOpen("Instale no seu celular"))));
  await send("Emulation.setUserAgentOverride", { userAgent: "" });

  console.log("50 · post não encontrado");
  await go("/posts/nao-existe", hasText("Post não encontrado"));
  await sleep(500);
  const page = await text();
  check("explica que o post pode ter virado rascunho", page.includes("virou rascunho"));
  check("oferece os botões Caixa de entrada e Buscar", page.includes("Caixa de entrada") && page.includes("Buscar"));
  check("oferece o post mais recente", /recentes/i.test(page));
  await shot("50-nao-encontrado");

  console.log("52 · contato na fila, sem conexão");
  await go("/contato", hasText("Escrever mensagem"));
  await evaluate(`[...document.querySelectorAll('main button')].find((x) => x.innerText.trim() === 'Escrever mensagem').click()`);
  await sleep(700);
  const fill = (id, value) =>
    evaluate(`(() => {
      const el = document.getElementById('${id}');
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await fill("from", "Ana Souza <ana@example.com>");
  await fill("subject", "Oportunidade de projeto");
  await fill("body", "Gostei do seu trabalho e queria conversar sobre um projeto.");
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  await sleep(600);
  check("sem conexão a mensagem entra na fila", (await text()).includes("Na fila para enviar") && (await text()).includes("Oportunidade de projeto"));
  check("nada chegou ao servidor ainda", withD1((db) => db.prepare("select count(*) n from message").get().n) === 0);
  await shot("52-na-fila");
  await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  let arrived = false;
  for (let i = 0; i < 40 && !arrived; i += 1) {
    await sleep(250);
    arrived = withD1((db) => db.prepare("select count(*) n from message where subject = 'Oportunidade de projeto'").get().n) === 1;
  }
  check("ao voltar a conexão a mensagem é enviada ao servidor", arrived);
  await sleep(500);
  check("e sai da fila", !(await text()).includes("Na fila para enviar"));

  console.log("cancelar o envio");
  await go("/contato", hasText("Escrever mensagem"));
  await evaluate(`[...document.querySelectorAll('main button')].find((x) => x.innerText.trim() === 'Escrever mensagem').click()`);
  await sleep(700);
  await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await fill("from", "Ana Souza <ana@example.com>");
  await fill("subject", "Vai ser cancelada");
  await fill("body", "Gostei do seu trabalho e queria conversar sobre um projeto.");
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  await sleep(500);
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Cancelar envio').click()`);
  await sleep(300);
  await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await sleep(1500);
  check("Cancelar envio tira da fila e nada é enviado", withD1((db) => db.prepare("select count(*) n from message where subject = 'Vai ser cancelada'").get().n) === 0);

  console.log("51 · sessão expirada");
  await viewport(1280, 800, false);
  await loginThroughTheScreen(b, author);
  await viewport(390, 844, true);
  // Open the author inbox inside the app, with a valid session, then end the session on the server
  // (a real expiry): the next author request answers 401, with the page already open.
  withD1((db) => db.prepare("insert into message (id, name, email, subject, body, client_hash, created_at) values (?, ?, ?, ?, ?, ?, ?)").run(crypto.randomUUID(), "Maria Souza", "maria@example.com", "Oportunidade de projeto", "Mensagem de prova.", "prova-sessao", Date.now()));
  await evaluate(`document.querySelector('button[aria-label="Abrir menu"], a[aria-label="Abrir menu"]').click()`);
  await sleep(700);
  await evaluate(`[...document.querySelectorAll('a[href="/mensagens"]')].at(-1).click()`);
  await sleep(2000);
  // Open the message while the session is valid, then end it and act on the open page.
  await evaluate(`document.querySelector('a[href^="/mensagens/"]').click()`);
  await sleep(2000);
  withD1((db) => db.prepare("delete from session where user_id = ?").run(author.id));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.includes('Marcar como não lida')).click()`);
  await sleep(2000);
  check("a sessão expirada abre a folha “Sua sessão expirou” com o botão Entrar", (await evaluate(dialogOpen("Sua sessão expirou"))) && (await evaluate(`document.querySelector('dialog[open] a[href="/login"]')?.innerText`)) === "Entrar");
  await shot("51-sessao-expirada");

  check("sem erros no console", b.consoleErrors.length === 0);
  if (b.consoleErrors.length) {console.log(b.consoleErrors);}
} finally {
  withD1((db) => db.exec("delete from message where client_hash = 'prova-sessao'"));
  removeAuthor(author);
  await b?.close?.();
  await stack.stop?.();
}
