#!/usr/bin/env node
// Proof for attachments, the cover and the version history, against the REAL local stack: the author
// sends a cover and files from the editor (real file inputs, DevTools DOM.setFileInputFiles), refusals
// (type, signature, size), removal, two saves and the history (versions read, diffed, restored), then
// publishes, and an anonymous reader (a fresh browser profile, no cookies) sees the cover and the file.
// A draft's attachment is 404 for anyone but the author. Every row and object this run made is removed
// in `finally`. Screenshots go to proof/anexos/; open each PNG before claiming "done".
//
//   node scripts/prove-anexos.mjs           (set EDGE_PATH to your Edge/Chrome binary if needed)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const RUN_START = Date.now();
const OUT = "proof/anexos";
const PUBLIC = "com-anexos";
const DRAFT = "rascunho-com-anexo";
const SLUGS = [PUBLIC, DRAFT];
const ORIGINAL = "Texto original do post.";
const PANEL = 'aside[aria-label="Detalhes do e-mail"]';
const READER_ASIDE = 'aside[aria-label="Neste e-mail"]';
// A 1x1 PNG, and the smallest bytes the server takes as a PDF (it checks the "%PDF" signature).
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << >>\n%%EOF\n");

const scratch = join(tmpdir(), `prove-anexos-${RUN_START}`);
mkdirSync(scratch, { recursive: true });
const fileAt = (name, bytes) => {
  const path = join(scratch, name);
  writeFileSync(path, bytes);
  return path;
};

const row = (slug) => withD1((db) => db.prepare("select * from post where slug = ?").get(slug));
const attachmentsOf = (postId) =>
  withD1((db) => db.prepare("select id, kind, name from attachment where post_id = ? order by created_at").all(postId));
const versionCount = (postId) =>
  withD1((db) => db.prepare("select count(*) c from post_version where post_id = ?").get(postId).c);

/** Polls a database read until it holds (the D1 file is written by the server, not by the page). */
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

/** Hands a local file to a file input through the DevTools protocol, the way a file picker would. */
async function attach(b, selector, path) {
  const doc = await b.send("DOM.getDocument", { depth: -1 });
  const found = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector });
  await b.send("DOM.setFileInputFiles", { nodeId: found.result.nodeId, files: [path] });
}

/** Clicks a button inside `scope` (a browser-side expression) whose visible text is `text`. */
const clickIn = (b, scope, text) =>
  b.evaluate(`(() => { const s = ${scope}; const el = s && [...s.querySelectorAll('button')].find((x) => x.innerText.trim() === ${JSON.stringify(text)}); if (!el) { return false; } el.click(); return true; })()`);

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
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "anexos" });
  const { go, shot, evaluate, viewport, fill, clickText, waitFor, insertText, press, dialog } = b;
  dialog.accept = true;
  await viewport(1280, 900, false);
  check("o autor entra pela tela", await loginThroughTheScreen(b, author));

  console.log("Editor: um post novo, salvo como rascunho pelo texto");
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  await fill("subject", "Com anexos");
  await evaluate(`document.getElementById('body').focus()`);
  await insertText(ORIGINAL);
  check("o rascunho é salvo sozinho, com o texto", Boolean(await until(() => row(PUBLIC)?.status === "draft" && String(row(PUBLIC).body) === ORIGINAL)));
  const id = row(PUBLIC).id;

  console.log("Capa: envio pelo input de arquivo");
  await attach(b, "#capa-arquivo", fileAt("capa.png", PNG));
  check("a capa aparece no editor, com a miniatura carregada", await waitFor(`(() => { const i = document.querySelector('${PANEL} img[alt="Capa deste post"]'); return !!i && i.complete && i.naturalWidth > 0; })()`));
  check("D1: a capa é um anexo do tipo cover", Boolean(await until(() => attachmentsOf(id).some((a) => a.kind === "cover"))));

  console.log("Anexos: arquivo de texto e PDF");
  await attach(b, "#anexo-arquivo", fileAt("notas.txt", "Notas do anexo.\n<b>isto é texto, não HTML</b>\n"));
  check("o TXT aparece na lista, pelo nome", await waitFor(`[...document.querySelectorAll('${PANEL} li')].some((li) => li.innerText.includes('notas.txt'))`));
  await attach(b, "#anexo-arquivo", fileAt("curriculo-teste.pdf", PDF));
  check("o PDF aparece na lista, pelo nome", await waitFor(`[...document.querySelectorAll('${PANEL} li')].some((li) => li.innerText.includes('curriculo-teste.pdf'))`));
  check("o botão de Markdown de cada anexo está na tela", await evaluate(`!!document.querySelector('[aria-label="Copiar Markdown de curriculo-teste.pdf"]') && !!document.querySelector('[aria-label="Copiar Markdown de notas.txt"]')`));
  check("D1: dois anexos (file/image) gravados no post", Boolean(await until(() => attachmentsOf(id).filter((a) => a.kind !== "cover").length === 2)));
  await shot("01-capa-e-anexos-no-editor");

  console.log("Recusas: tipo, assinatura e tamanho, com a mensagem em português");
  await attach(b, "#anexo-arquivo", fileAt("virus.exe", Buffer.from("MZ")));
  check("tipo não permitido (.exe) é recusado antes de sair da tela", await waitFor(`[...document.querySelectorAll('${PANEL} [role=alert]')].some((a) => a.innerText.includes('não é um tipo permitido'))`));
  await shot("02-tipo-recusado");
  await attach(b, "#anexo-arquivo", fileAt("falso.png", "isto não é uma imagem PNG"));
  check("um .png que não é PNG é recusado pelo servidor, com a mensagem dele", await waitFor(`[...document.querySelectorAll('${PANEL} [role=alert]')].some((a) => a.innerText.includes('não corresponde ao tipo do arquivo'))`));
  await attach(b, "#anexo-arquivo", fileAt("grande.txt", Buffer.alloc(10 * 1024 * 1024 + 1, 0x61)));
  check("arquivo acima de 10 MiB é recusado, com o limite em português", await waitFor(`[...document.querySelectorAll('${PANEL} [role=alert]')].some((a) => a.innerText.includes('passa do limite de 10 MB'))`));
  check("nada recusado chegou ao D1", attachmentsOf(id).every((a) => !["virus.exe", "falso.png", "grande.txt"].includes(a.name)));

  console.log("Histórico real: duas edições, a folha, a diferença e a restauração");
  await evaluate(`document.getElementById('body').focus()`);
  await press("End");
  await insertText(" Primeira edição.");
  check("a primeira edição é salva", Boolean(await until(() => String(row(PUBLIC).body).includes("Primeira edição."))));
  await press("End");
  await insertText(" Segunda edição.");
  check("a segunda edição é salva", Boolean(await until(() => String(row(PUBLIC).body).includes("Segunda edição."))));
  check("D1: cada salvamento que mudou o texto guardou uma versão (pelo menos duas)", (await until(() => versionCount(id) >= 2)) !== false);

  const opened = await evaluate(`(() => { const el = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.innerText.includes('Histórico') && !x.disabled); if (!el) { return false; } el.click(); return true; })()`);
  check("o link Histórico está ativo com o post salvo e abre a folha", opened && (await waitFor(`!!document.querySelector('dialog[aria-label="Histórico de versões"]')?.open && document.querySelectorAll('dialog[aria-label="Histórico de versões"] button[aria-pressed]').length >= 2`)));
  await evaluate(`(() => { const items = [...document.querySelectorAll('dialog[aria-label="Histórico de versões"] button[aria-pressed]')]; items.at(-1)?.click(); })()`);
  check("escolher a versão mais antiga mostra a diferença para o texto atual", await waitFor(`(() => { const s = document.querySelector('section[aria-label="Versão escolhida"]'); return !!s && s.innerText.includes('Ao restaurar') && s.innerText.includes('Segunda edição.') && s.innerText.includes('${ORIGINAL}'); })()`));
  await shot("03-historico-versoes-reais");
  check("restaurar pede confirmação antes de gravar", await clickIn(b, `document.querySelector('dialog[aria-label="Histórico de versões"]')`, "Restaurar esta versão") && (await waitFor(`!!document.querySelector('dialog[aria-label="Histórico de versões"] [data-agent-confirm]')`)));
  await clickIn(b, `document.querySelector('dialog[aria-label="Histórico de versões"]')`, "Confirmar restauração");
  check("restaurada, a versão vira o texto do editor (sem a segunda edição)", await waitFor(`(() => { const t = document.getElementById('body')?.innerText ?? ''; return t.includes('${ORIGINAL}') && !t.includes('Segunda edição.'); })()`));
  check("D1: o post voltou ao texto da versão", Boolean(await until(() => row(PUBLIC).body === ORIGINAL)));
  check("D1: a restauração gravou antes o estado atual (agora são pelo menos três versões)", (await until(() => versionCount(id) >= 3)) !== false);
  check("o histórico fechou depois de restaurar", await waitFor(`!document.querySelector('dialog[aria-label="Histórico de versões"][open]')`));
  await shot("04-restaurada-no-editor");

  console.log("Remover um anexo: confirmação e depois a remoção de verdade");
  await evaluate(`(() => { const li = [...document.querySelectorAll('${PANEL} li')].find((l) => l.innerText.includes('notas.txt')); const el = li && [...li.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Remover'); el?.click(); })()`);
  check("o Remover pede confirmação com o nome do anexo", await waitFor(`!!document.querySelector('${PANEL} button[data-agent-confirm*="notas.txt"]')`));
  await evaluate(`document.querySelector('${PANEL} button[data-agent-confirm*="notas.txt"]').click()`);
  check("D1: o TXT foi removido e o PDF continua", Boolean(await until(() => attachmentsOf(id).every((a) => a.name !== "notas.txt") && attachmentsOf(id).some((a) => a.name === "curriculo-teste.pdf"))));
  check("a lista deixa de mostrar o TXT", await waitFor(`![...document.querySelectorAll('${PANEL} li')].some((li) => li.innerText.includes('notas.txt'))`));

  console.log("Publicar: quem lê, sem login, vê a capa e o PDF");
  await clickText("Publicar");
  check("publicado pelo botão", await waitFor(`location.pathname === '/posts/${PUBLIC}'`));
  check("D1: publicado", row(PUBLIC)?.status === "published");

  reader = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "leitor" });
  await reader.viewport(1280, 900, false);
  await reader.go(`/posts/${PUBLIC}`, hasText("Com anexos"));
  check("sem login, a capa do post aparece na leitura", await reader.waitFor(`(() => { const i = document.querySelector('article img[alt^="Capa de"]'); return !!i && i.complete && i.naturalWidth > 0; })()`));
  check("sem login, o PDF aparece entre os anexos", await reader.waitFor(`[...document.querySelectorAll('${READER_ASIDE} button')].some((x) => x.innerText.includes('curriculo-teste.pdf'))`));
  check("o TXT removido não aparece para quem lê", !(await reader.evaluate(`document.querySelector('${READER_ASIDE}').innerText.includes('notas.txt')`)));
  await reader.shot("05-leitura-publica-com-capa");

  const coverUrl = await reader.evaluate(`document.querySelector('article img[alt^="Capa de"]').getAttribute('src')`);
  const coverRes = await fetch(coverUrl);
  check("GET da capa: 200, image/png, nosniff", coverRes.status === 200 && coverRes.headers.get("content-type") === "image/png" && coverRes.headers.get("x-content-type-options") === "nosniff");

  await reader.evaluate(`[...document.querySelectorAll('${READER_ASIDE} button')].find((x) => x.innerText.includes('curriculo-teste.pdf')).click()`);
  check("a folha do anexo abre com o nome real", await reader.waitFor(`!!document.querySelector('dialog[aria-label="Anexo: curriculo-teste.pdf"][open]')`));
  const pdfUrl = await reader.evaluate(`document.querySelector('dialog[aria-label="Anexo: curriculo-teste.pdf"] a[download]').getAttribute('href')`);
  const pdfRes = await fetch(pdfUrl);
  check("GET do PDF: 200, application/pdf, nosniff e download (attachment)", pdfRes.status === 200 && pdfRes.headers.get("content-type") === "application/pdf" && pdfRes.headers.get("x-content-type-options") === "nosniff" && (pdfRes.headers.get("content-disposition") ?? "").startsWith("attachment"));
  await reader.shot("06-leitura-folha-do-pdf");

  console.log("Rascunho: o anexo não sai para quem não é o autor");
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  await fill("subject", "Rascunho com anexo");
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("Rascunho.");
  await attach(b, "#anexo-arquivo", fileAt("rascunho.txt", "Só o autor vê isto.\n"));
  check("o anexo do rascunho aparece na lista do autor", await waitFor(`[...document.querySelectorAll('${PANEL} li')].some((li) => li.innerText.includes('rascunho.txt'))`));
  const draftId = row(DRAFT)?.id;
  check("o rascunho existe no D1 antes do anexo sair", Boolean(draftId));
  const draftUrl = await b.evaluate(`[...document.querySelectorAll('${PANEL} li a')].find((a) => (a.getAttribute('href') ?? '').includes('/attachments/'))?.getAttribute('href') ?? null`);
  check("o autor vê o anexo do rascunho (200)", draftUrl ? (await b.evaluate(`fetch(${JSON.stringify(draftUrl)}, { credentials: 'include' }).then((r) => r.status)`)) === 200 : false);
  check("sem login, o anexo do rascunho dá 404 (não se revela que existe)", draftUrl !== null && (await fetch(draftUrl)).status === 404);
  await shot("07-rascunho-com-anexo");

  await clickIn(b, `document.querySelector('${PANEL}')`, "Remover");
  check("remover o anexo do rascunho pede confirmação", await waitFor(`!!document.querySelector('${PANEL} button[data-agent-confirm*="rascunho.txt"]')`));
  await evaluate(`document.querySelector('${PANEL} button[data-agent-confirm*="rascunho.txt"]').click()`);
  check("D1: o anexo do rascunho foi removido", Boolean(await until(() => draftId && attachmentsOf(draftId).length === 0)));
  check("sem anexos, a lista diz isso", await waitFor(`document.querySelector('${PANEL}').innerText.includes('Nenhum anexo ainda.')`));

  check("sem exceções não tratadas no console", b.consoleErrors.length === 0 && reader.consoleErrors.length === 0);
} finally {
  // Attachments are objects in R2 too: each one is deleted through the API while the author is still signed in.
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
