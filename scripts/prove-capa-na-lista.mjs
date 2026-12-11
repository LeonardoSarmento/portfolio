#!/usr/bin/env node
// Proof, against the REAL local stack, for two things:
//  1. The post list carries the REAL cover and the REAL attachment count (API post.list), no longer a
//     simulated thumbnail: a post with a cover and a file shows its image on the phone list and a clip
//     with "1 anexo" on the desktop list; a post with neither shows the gradient and no clip.
//  2. The phone editor has the cover and the attachments (they used to exist only in the desktop side
//     panel): sent from the phone layout through the real file inputs, stored in D1, shown on screen.
// Every row and object this run made is removed in `finally`. Screenshots go to proof/capa-na-lista/;
// open each PNG before claiming "done".
//
//   node scripts/prove-capa-na-lista.mjs    (set EDGE_PATH to your Edge/Chrome binary if needed)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const RUN_START = Date.now();
const OUT = "proof/capa-na-lista";
const WITH = "capa-na-lista";
const PLAIN = "sem-anexo-na-lista";
const PHONE = "anexos-no-celular";
const SLUGS = [WITH, PLAIN, PHONE];
const PANEL = 'aside[aria-label="Detalhes do e-mail"]';
const MOBILE = '[data-testid="phone-attachments"]';
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

const scratch = join(tmpdir(), `prove-capa-${RUN_START}`);
mkdirSync(scratch, { recursive: true });
const fileAt = (name, bytes) => {
  const path = join(scratch, name);
  writeFileSync(path, bytes);
  return path;
};

const row = (slug) => withD1((db) => db.prepare("select * from post where slug = ?").get(slug));
const attachmentsOf = (postId) =>
  withD1((db) => db.prepare("select id, kind, name from attachment where post_id = ? order by created_at").all(postId));

async function until(read, ms = 15_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const value = read();
    if (value) {
      return value;
    }
    await sleep(250);
  }
  return false;
}

async function attach(b, selector, path) {
  const doc = await b.send("DOM.getDocument", { depth: -1 });
  const found = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector });
  await b.send("DOM.setFileInputFiles", { nodeId: found.result.nodeId, files: [path] });
}

const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);

let author;
let b;
let reader;
try {
  if (SLUGS.some((slug) => row(slug))) {
    throw new Error(`Já existe um post com um destes endereços no D1 local (${SLUGS.join(", ")}); esta prova não mexe nele.`);
  }
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "capa-lista" });
  const { go, shot, evaluate, viewport, fill, clickText, waitFor, insertText } = b;
  await viewport(1280, 900, false);
  check("o autor entra pela tela", await loginThroughTheScreen(b, author));

  const newPost = async (subject, text) => {
    await go("/escrever", hasText("Editar"));
    await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
    await fill("subject", subject);
    await evaluate(`document.getElementById('body').focus()`);
    await insertText(text);
  };

  console.log("Desktop: um post com capa e um arquivo, e um post sem nada, os dois publicados");
  await newPost("Capa na lista", "Post com capa e um arquivo.");
  check("o rascunho é salvo", Boolean(await until(() => row(WITH)?.status === "draft")));
  const withId = row(WITH).id;
  await attach(b, "#capa-arquivo", fileAt("capa.png", PNG));
  check("a capa aparece no painel", await waitFor(`(() => { const i = document.querySelector('${PANEL} img[alt="Capa deste post"]'); return !!i && i.complete && i.naturalWidth > 0; })()`));
  await attach(b, "#anexo-arquivo", fileAt("notas.txt", "Notas.\n"));
  check("o arquivo aparece no painel", await waitFor(`[...document.querySelectorAll('${PANEL} li')].some((li) => li.innerText.includes('notas.txt'))`));
  check("D1: uma capa e um arquivo", Boolean(await until(() => { const k = attachmentsOf(withId).map((a) => a.kind).sort().join(); return k === "cover,file"; })));
  await clickText("Publicar");
  check("publicado", await waitFor(`location.pathname === '/posts/${WITH}'`));

  await newPost("Sem anexo na lista", "Post sem capa e sem arquivo.");
  check("o segundo rascunho é salvo", Boolean(await until(() => row(PLAIN)?.status === "draft")));
  await clickText("Publicar");
  check("o segundo publicado", await waitFor(`location.pathname === '/posts/${PLAIN}'`));

  console.log("Celular: o editor tem capa e anexos");
  await viewport(390, 844, true);
  await go("/escrever", hasText("Rascunho"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  check("a seção Capa e anexos existe na tela do celular", await waitFor(`!!document.querySelector('${MOBILE}')`));
  check("há um único campo de capa e um de anexos na página (o painel do desktop não os duplica)", await evaluate(`document.querySelectorAll('#capa-arquivo').length === 1 && document.querySelectorAll('#anexo-arquivo').length === 1 && !!document.querySelector('${MOBILE} #capa-arquivo')`));
  check("a seção cabe em 390 px, sem rolagem horizontal", await b.noHScroll());
  await fill("subject", "Anexos no celular");
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("Texto escrito no celular.");
  check("o rascunho do celular é salvo", Boolean(await until(() => row(PHONE)?.status === "draft")));
  const phoneId = row(PHONE).id;
  await evaluate(`document.querySelector('${MOBILE}').scrollIntoView({ block: 'center' })`);
  await shot("01-celular-capa-e-anexos-vazios");
  await attach(b, "#capa-arquivo", fileAt("capa-celular.png", PNG));
  check("a capa enviada do celular aparece, carregada", await waitFor(`(() => { const i = document.querySelector('${MOBILE} img[alt="Capa deste post"]'); return !!i && i.complete && i.naturalWidth > 0; })()`));
  await attach(b, "#anexo-arquivo", fileAt("roteiro.txt", "Roteiro.\n"));
  check("o arquivo enviado do celular aparece na lista", await waitFor(`[...document.querySelectorAll('${MOBILE} li')].some((li) => li.innerText.includes('roteiro.txt'))`));
  check("D1: capa e arquivo gravados no post do celular", Boolean(await until(() => { const k = attachmentsOf(phoneId).map((a) => a.kind).sort().join(); return k === "cover,file"; })));
  await evaluate(`document.querySelector('${MOBILE}').scrollIntoView({ block: 'center' })`);
  await shot("02-celular-capa-e-anexos-enviados");
  check("sem rolagem horizontal depois dos envios", await b.noHScroll());
  await evaluate(`(() => { const li = [...document.querySelectorAll('${MOBILE} li')].find((l) => l.innerText.includes('roteiro.txt')); [...li.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Remover')?.click(); })()`);
  check("remover pede confirmação, também no celular", await waitFor(`!!document.querySelector('${MOBILE} button[data-agent-confirm*="roteiro.txt"]')`));
  await evaluate(`document.querySelector('${MOBILE} button[data-agent-confirm*="roteiro.txt"]').click()`);
  check("D1: o arquivo foi removido e a capa ficou", Boolean(await until(() => attachmentsOf(phoneId).map((a) => a.kind).join() === "cover")));

  console.log("Desktop de volta: o painel lateral continua com capa e anexos");
  await viewport(1280, 900, false);
  await go(`/escrever/${phoneId}`, hasText("Editar"));
  check("no desktop, o painel tem a capa e a seção do celular não existe", await waitFor(`!!document.querySelector('${PANEL} img[alt="Capa deste post"]') && !document.querySelector('${MOBILE}')`));

  console.log("Leitor: a lista mostra a capa e a contagem reais");
  reader = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "leitor-lista" });
  const rowOf = (slug) => `document.querySelector('a[href^="/posts/${slug}"]')`;
  await reader.viewport(1280, 900, false);
  await reader.go("/posts", hasText("Sem anexo na lista"));
  check("desktop: o post com arquivo mostra o clipe com “1 anexo”", await reader.waitFor(`${rowOf(WITH)}?.querySelector('[data-testid=row-attachments]')?.getAttribute('aria-label') === '1 anexo' && ${rowOf(WITH)}.querySelector('[data-testid=row-attachments]').innerText.trim() === '1'`));
  check("desktop: o post sem arquivo não tem clipe", await reader.evaluate(`!${rowOf(PLAIN)}.querySelector('[data-testid=row-attachments]')`));
  await reader.shot("03-lista-desktop-com-clipe");

  await reader.viewport(390, 844, true);
  await reader.go("/posts", hasText("Sem anexo na lista"));
  check("celular: o post com capa mostra a imagem real, carregada", await reader.waitFor(`(() => { const i = ${rowOf(WITH)}?.querySelector('img[data-testid=row-cover]'); return !!i && i.complete && i.naturalWidth > 0 && i.getAttribute('src').includes('/attachments/'); })()`));
  check("celular: o post sem capa continua com o degradê, sem imagem", await reader.evaluate(`!${rowOf(PLAIN)}.querySelector('img[data-testid=row-cover]')`));
  check("celular: a lista cabe em 390 px", await reader.noHScroll());
  await reader.shot("04-lista-celular-com-capa-real");

  check("sem exceções não tratadas no console", b.consoleErrors.length === 0 && reader.consoleErrors.length === 0);
} finally {
  if (b && author) {
    for (const slug of SLUGS) {
      const found = row(slug);
      for (const attachment of found ? attachmentsOf(found.id) : []) {
        await b
          .evaluate(`fetch('${stack.serverUrl}/attachments/${attachment.id}', { method: 'DELETE', credentials: 'include' }).then((r) => r.status)`)
          .catch(() => undefined);
      }
    }
  }
  reader?.close();
  b?.close();
  withD1((db) => {
    for (const slug of SLUGS) {
      const found = db.prepare("select id from post where slug = ? and created_at >= ?").get(slug, RUN_START);
      if (found) {
        db.prepare("delete from attachment where post_id = ?").run(found.id);
        db.prepare("delete from post_version where post_id = ?").run(found.id);
        db.prepare("delete from post where id = ?").run(found.id);
      }
    }
  });
  rmSync(scratch, { recursive: true, force: true });
  removeAuthor(author);
  await stack.stop();
}
