#!/usr/bin/env node
// Proof for the drafts list on the phone and for its "⋯" menu, against the REAL local stack (`alchemy dev`):
// the menu (title, status, actions), the swipe that opens "Editar" and "Excluir" while the row's text stays
// where it is, the tap that closes it, a vertical drag that must not open it, a full swipe that asks to delete
// (cancel keeps the post, confirm removes it from the local D1) and one row open at a time. Touch is real
// touch input (CDP), not a click. Screenshots go to proof/rascunhos-swipe/; open each PNG before claiming "done".
//
//   node scripts/prove-rascunhos-swipe.mjs      (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();

const PREFIX = "Prova swipe";
const subjects = ["A", "B", "C"].map((l) => `${PREFIX} ${l}`);
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);

const inDb = (subject) => withD1((db) => db.prepare("select count(*) n from post where subject = ?").get(subject).n);

let author;
let b;
try {
  withD1((db) => {
    subjects.forEach((subject, i) => {
      db.prepare("insert into post (id, slug, subject, body, labels, status) values (?, ?, ?, ?, '[]', 'draft')")
        .run(crypto.randomUUID(), `prova-swipe-${i}`, subject, `Texto do rascunho ${i}.`);
    });
  });
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/rascunhos-swipe", name: "rascunhos-swipe" });
  const { go, shot, evaluate, viewport, fill, waitText, waitFor, clickText, text, send } = b;

  await viewport(1280, 800, false);
  let signedIn = false;
  for (let attempt = 0; attempt < 3 && !signedIn; attempt += 1) {
    await go("/login", hasText("Esqueci a senha"));
    await sleep(500);
    await fill("email", author.email);
    await fill("password", author.password);
    await evaluate(`document.querySelector('button[type=submit]').click()`);
    signedIn = await waitText("Olá, Autor", 8000);
  }
  check("o autor entra", signedIn);

  console.log("O contador de rascunhos da barra é o do banco");
  await go("/rascunhos", hasText(subjects[0]));
  const draftsInDb = () => withD1((db) => db.prepare("select count(*) n from post where status != 'published'").get().n);
  const sidebarDrafts = () => evaluate(`(() => { const a = document.querySelector('nav[aria-label="Área do autor"] a[aria-label="Rascunhos"]'); const m = /(\\d+)\\s*$/.exec(a ? a.innerText.trim() : ''); return m ? Number(m[1]) : null; })()`);
  let shown = null;
  for (let i = 0; i < 25 && shown !== draftsInDb(); i += 1) {shown = await sidebarDrafts(); if (shown !== draftsInDb()) {await sleep(200);}}
  check(`a barra mostra quantos rascunhos existem de verdade (${shown} de ${draftsInDb()})`, shown === draftsInDb());

  console.log("O menu da linha");
  await go("/rascunhos", hasText(subjects[0]));
  await evaluate(`document.querySelector('button[aria-label="Mais ações para ${subjects[0]}"]').click()`);
  check("o botão ⋯ abre o menu", await waitFor(`!!document.querySelector('[role=menu]')`));
  const menu = () => evaluate(`document.querySelector('[role=menu]')?.innerText ?? ''`);
  check("o menu diz de qual post é (título e situação)", (await menu()).includes(subjects[0]) && /Rascunho/.test(await menu()));
  check("o rascunho oferece 'Continuar escrevendo' e 'Excluir'", /Continuar escrevendo/.test(await menu()) && /Excluir/.test(await menu()));
  check("as ações têm ícone", await evaluate(`document.querySelectorAll('[role=menu] [role=menuitem] svg').length >= 2`));
  check("o botão ⋯ tem pelo menos 44 px (alvo de toque)", await evaluate(`(() => { const r = document.querySelector('button[aria-label^="Mais ações para"]').getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })()`));
  await shot("1-menu");
  await evaluate(`[...document.querySelectorAll('[role=menuitem]')].find((i) => i.innerText.includes('Excluir')).click()`);
  check("excluir pelo menu ainda pede confirmação em duas etapas", await waitFor(`document.querySelector('[role=menu]')?.innerText.includes('Confirmar exclusão')`));
  check("nada foi apagado pelo menu antes da confirmação", inDb(subjects[0]) === 1);
  await shot("2-menu-confirmar");
  await b.press("Escape");

  console.log("O swipe no celular");
  await viewport(390, 844, true);
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await go("/rascunhos", hasText(subjects[0]));
  const rowOf = (subject) => `[...document.querySelectorAll('li[data-armed]')].find((l) => l.innerText.includes(${JSON.stringify(subject)}))`;
  const rect = (subject) => evaluate(`(() => { const r = ${rowOf(subject)}.getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; })()`);
  // How much of the buttons shows, in px, read from the row's own clip.
  const revealed = (subject) => evaluate(`(() => { const li = ${rowOf(subject)}; const m = /([\\d.]+)px\\)$/.exec(getComputedStyle(li.querySelector('[style*="clip-path"]')).clipPath); return m ? Math.round(li.clientWidth - Number(m[1])) : 0; })()`);
  const titleLeft = (subject) => evaluate(`${rowOf(subject)}.querySelector('b').getBoundingClientRect().left`);

  const swipe = async (subject, fromFrac, toFrac, { steps = 14, delay = 16, hold = false } = {}) => {
    const r = await rect(subject);
    const y = r.y;
    const x0 = r.x + r.w * fromFrac;
    const x1 = r.x + r.w * toFrac;
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= steps; i += 1) {
      await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / steps, y }] });
      await sleep(delay);
    }
    if (!hold) {await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });}
  };
  const release = () => send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  const before = await titleLeft(subjects[0]);
  await swipe(subjects[0], 0.8, 0.45, { delay: 30 });
  await sleep(500);
  const open = await revealed(subjects[0]);
  check(`um arrasto médio abre os botões (mostra ${open} px, esperado 168)`, open === 168);
  check("o texto da linha não saiu do lugar", Math.abs((await titleLeft(subjects[0])) - before) < 1);
  check("aparecem 'Editar' e 'Excluir'", await evaluate(`/Editar/.test(${rowOf(subjects[0])}.innerText) && /Excluir/.test(${rowOf(subjects[0])}.innerText)`));
  await shot("3-swipe-aberto");

  console.log("Tocar na linha aberta só fecha");
  const r0 = await rect(subjects[0]);
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r0.x + 40, y: r0.y }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(600);
  check("a linha fecha", (await revealed(subjects[0])) === 0);
  check("e o post não abriu (segue na lista)", await evaluate(`location.pathname === '/rascunhos'`));

  console.log("Um arrasto na vertical não abre nada");
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r0.x + r0.w * 0.7, y: r0.y }] });
  for (let i = 1; i <= 8; i += 1) {
    await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: r0.x + r0.w * 0.7 - i, y: r0.y + i * 8 }] });
    await sleep(16);
  }
  await release();
  await sleep(500);
  check("rolar a lista não abre os botões", (await revealed(subjects[0])) === 0);

  console.log("Um toque rápido e curto também abre (velocidade)");
  await swipe(subjects[1], 0.85, 0.62, { steps: 4, delay: 8 });
  await sleep(500);
  check("o arrasto curto e rápido abre", (await revealed(subjects[1])) === 168);

  console.log("Só uma linha aberta por vez");
  await swipe(subjects[2], 0.8, 0.45, { delay: 30 });
  await sleep(500);
  check("abrir a C fecha a B", (await revealed(subjects[2])) === 168 && (await revealed(subjects[1])) === 0);
  await swipe(subjects[2], 0.5, 0.9, { delay: 20 });
  await sleep(500);
  check("arrastar para a direita fecha", (await revealed(subjects[2])) === 0);

  console.log("Arrastar até o fim pede para excluir");
  await swipe(subjects[0], 0.9, 0.05, { steps: 16, delay: 16, hold: true });
  check("com o dedo ainda na tela, a linha avisa 'Solte para excluir'", await waitFor(`${rowOf(subjects[0])}.getAttribute('data-armed') === 'true' && ${rowOf(subjects[0])}.innerText.includes('Solte para excluir')`, 3000));
  check("o texto da linha segue onde estava", Math.abs((await titleLeft(subjects[0])) - before) < 1);
  await sleep(300); // the buttons finish fading out
  await shot("4-solte-para-excluir");
  await release();
  check("ao soltar, abre a confirmação com o nome do post", await waitFor(`document.body.innerText.includes('Excluir este post?') && document.body.innerText.includes(${JSON.stringify(subjects[0])})`));
  check("nada foi apagado ainda", inDb(subjects[0]) === 1);
  await shot("5-confirmar-exclusao");
  await clickText("Cancelar");
  check("cancelar fecha a confirmação e a linha", await waitFor(`!document.body.innerText.includes('Excluir este post?')`) && (await waitFor(`true`)) && (await (async () => { await sleep(500); return (await revealed(subjects[0])) === 0; })()));
  check("e o post continua no banco", inDb(subjects[0]) === 1);

  console.log("Confirmar de verdade");
  await swipe(subjects[0], 0.9, 0.05, { steps: 16, delay: 16 });
  check("a confirmação abre de novo", await waitFor(`document.body.innerText.includes('Excluir este post?')`));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Excluir' && x.hasAttribute('data-agent-confirm')).click()`);
  check("o post some do banco", await (async () => { for (let i = 0; i < 40; i += 1) { if (inDb(subjects[0]) === 0) {return true;} await sleep(250); } return false; })());
  check("e da lista", await waitFor(`!document.body.innerText.includes(${JSON.stringify(subjects[0])})`));
  check("as outras continuam", inDb(subjects[1]) === 1 && inDb(subjects[2]) === 1 && (await text()).includes(subjects[1]));
  await shot("6-depois-de-excluir");

  check("sem exceções no console (fora o desencontro de hidratação conhecido)", b.consoleErrors.filter((e) => !String(e).startsWith("Uncaught Error: Hydration failed")).length === 0);
} finally {
  b?.close();
  withD1((db) => db.prepare("delete from post where subject like ?").run(`${PREFIX}%`));
  removeAuthor(author);
  await stack.stop();
}
