#!/usr/bin/env node
// Proof, against the REAL local stack, that the photos of the About page ("Fora do código") are managed
// from the platform: the author adds photos from the page itself (real file input), is refused for a wrong
// type, a fake image and a big file, describes a photo, reorders, and removes with a confirmation; an
// anonymous reader (a fresh browser profile) sees the gallery in that order with the descriptions, the
// image files are public and safe (nosniff), and the 12-photo ceiling is enforced by the server.
// Everything this run made is removed in `finally`. Screenshots go to proof/sobre-fotos/; open each PNG.
//
//   node scripts/prove-sobre-fotos.mjs      (set EDGE_PATH to your Edge/Chrome binary if needed)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const RUN_START = Date.now();
const OUT = "proof/sobre-fotos";
const GALLERY = "[data-testid=about-gallery]";
const EDITOR = "[data-testid=about-photos-editor]";
// Two small valid PNGs of different colours (the first red, the second blue) so the order is visible.
const RED = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFElEQVR42mP8z8Dwn4EIwDiqkL4KAC3UB/QRVb2vAAAAAElFTkSuQmCC", "base64");
const BLUE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFElEQVR42mNkYPj/n4EIwDiqkL4KAC8aA/mWvd87AAAAAElFTkSuQmCC", "base64");

const scratch = join(tmpdir(), `prove-sobre-fotos-${RUN_START}`);
mkdirSync(scratch, { recursive: true });
const fileAt = (name, bytes) => {
  const path = join(scratch, name);
  writeFileSync(path, bytes);
  return path;
};

const photos = () => withD1((db) => db.prepare("select id, name, alt, position from about_media order by position, created_at").all());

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

async function attach(b, selector, paths) {
  const doc = await b.send("DOM.getDocument", { depth: -1 });
  const found = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector });
  await b.send("DOM.setFileInputFiles", { nodeId: found.result.nodeId, files: paths });
}

const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);

let author;
let b;
let reader;
try {
  if (photos().length > 0) {
    throw new Error("Já há fotos do Sobre no D1 local; esta prova não mexe nelas.");
  }
  author = await bootstrapAuthor(stack);

  console.log("Leitor sem fotos: a seção não existe");
  reader = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "leitor-sobre" });
  await reader.viewport(1280, 900, false);
  await reader.go("/", hasText("Trajetória"));
  check("sem fotos e sem login, não há “Fora do código”", await reader.evaluate(`!document.querySelector('section[aria-label="Fora do código"]')`));
  check("sem login, não há botão para editar fotos", await reader.evaluate(`![...document.querySelectorAll('button')].some((x) => x.innerText.includes('Editar fotos'))`));

  b = await openBrowser({ baseUrl: stack.webUrl, outDir: OUT, name: "autor-sobre" });
  const { go, shot, evaluate, viewport, waitFor } = b;
  await viewport(1280, 900, false);
  check("o autor entra pela tela", await loginThroughTheScreen(b, author));

  console.log("Autor: a seção aparece vazia, com o botão de editar");
  await go("/", hasText("Trajetória"));
  check("o autor vê “Fora do código” mesmo sem fotos, com “Editar fotos”", await waitFor(`!!document.querySelector('section[aria-label="Fora do código"]') && [...document.querySelectorAll('button')].some((x) => x.innerText.trim() === 'Editar fotos')`));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Editar fotos').click()`);
  check("o editor abre, dizendo que ainda não há fotos", await waitFor(`!!document.querySelector('${EDITOR}') && document.querySelector('${EDITOR}').innerText.includes('Nenhuma foto ainda')`));

  console.log("Envio: duas fotos pelo input de arquivo");
  await attach(b, "#foto-sobre-arquivo", [fileAt("vermelha.png", RED)]);
  check("a primeira foto aparece no editor", await waitFor(`document.querySelectorAll('${EDITOR} [data-testid=about-photo-row]').length === 1`));
  await attach(b, "#foto-sobre-arquivo", [fileAt("azul.png", BLUE)]);
  check("a segunda foto aparece no editor", await waitFor(`document.querySelectorAll('${EDITOR} [data-testid=about-photo-row]').length === 2`));
  check("D1: duas fotos, na ordem de envio", Boolean(await until(() => { const p = photos(); return p.length === 2 && p[0].name === "vermelha.png" && p[1].name === "azul.png"; })));
  check("o contador diz 2 / 12", await evaluate(`document.querySelector('${EDITOR}').innerText.includes('2 / 12 fotos')`));
  await b.evaluate(`document.querySelector('${EDITOR}').scrollIntoView({ block: 'center' })`);
  await shot("01-editor-com-duas-fotos");

  console.log("Recusas: tipo, assinatura e tamanho, com a mensagem em português");
  await attach(b, "#foto-sobre-arquivo", [fileAt("virus.exe", Buffer.from("MZ"))]);
  check("tipo não permitido é recusado antes de sair da tela", await waitFor(`[...document.querySelectorAll('${EDITOR} [role=alert]')].some((a) => a.innerText.includes('não é uma imagem'))`));
  await attach(b, "#foto-sobre-arquivo", [fileAt("falsa.png", "isto não é uma imagem PNG")]);
  check("um .png que não é PNG é recusado pelo servidor, com a mensagem dele", await waitFor(`[...document.querySelectorAll('${EDITOR} [role=alert]')].some((a) => a.innerText.includes('não corresponde ao tipo do arquivo'))`));
  await attach(b, "#foto-sobre-arquivo", [fileAt("enorme.png", Buffer.alloc(5 * 1024 * 1024 + 1, 0x61))]);
  check("foto acima de 5 MB é recusada, com o limite em português", await waitFor(`[...document.querySelectorAll('${EDITOR} [role=alert]')].some((a) => a.innerText.includes('passa do limite de 5 MB'))`));
  check("D1: nada recusado foi gravado", photos().length === 2);
  await b.evaluate(`document.querySelector('${EDITOR}').scrollIntoView({ block: 'center' })`);
  await shot("02-foto-recusada");

  console.log("Descrição e ordem");
  const first = photos()[0];
  await evaluate(`(() => { const el = document.getElementById('foto-alt-${first.id}'); el.focus(); })()`);
  await b.insertText("Foto vermelha de teste");
  await evaluate(`document.getElementById('foto-alt-${first.id}').blur()`);
  check("D1: a descrição foi salva", Boolean(await until(() => photos().find((p) => p.id === first.id)?.alt === "Foto vermelha de teste")));
  await evaluate(`document.querySelector('[aria-label="Mover a foto 2 para antes"]').click()`);
  check("D1: mover a segunda para antes inverte a ordem", Boolean(await until(() => { const p = photos(); return p[0].name === "azul.png" && p[1].name === "vermelha.png"; })));
  check("o primeiro botão ← fica desativado na primeira foto", await waitFor(`document.querySelector('[aria-label="Mover a foto 1 para antes"]').disabled === true`));
  await b.evaluate(`document.querySelector('${EDITOR}').scrollIntoView({ block: 'center' })`);
  await shot("03-descricao-e-ordem");

  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Concluir').click()`);
  check("concluir fecha o editor e mostra a galeria com as duas imagens carregadas", await waitFor(`!document.querySelector('${EDITOR}') && (() => { const im = [...document.querySelectorAll('${GALLERY} img')]; return im.length === 2 && im.every((i) => i.complete && i.naturalWidth > 0); })()`));
  await b.evaluate(`document.querySelector('${GALLERY}').scrollIntoView({ block: 'center' })`);
  await shot("04-galeria-do-autor");

  console.log("Leitor: vê a galeria, na ordem, com a descrição, sem controles de edição");
  await reader.go("/", hasText("Fora do código"));
  // The images are lazy: they load when a reader scrolls to them, so the proof scrolls too.
  await reader.waitFor(`!!document.querySelector('${GALLERY}')`);
  await reader.evaluate(`document.querySelector('${GALLERY}').scrollIntoView({ block: 'center' })`);
  check("sem login, a galeria tem 2 imagens carregadas, na nova ordem (azul, depois vermelha)", await reader.waitFor(`(() => { const im = [...document.querySelectorAll('${GALLERY} img')]; return im.length === 2 && im.every((i) => i.complete && i.naturalWidth > 0) && im[0].getAttribute('src') !== im[1].getAttribute('src'); })()`));
  check("a segunda imagem leva a descrição que o autor escreveu", await reader.evaluate(`document.querySelectorAll('${GALLERY} img')[1].alt === 'Foto vermelha de teste'`));
  check("o leitor não vê “Editar fotos”", await reader.evaluate(`![...document.querySelectorAll('button')].some((x) => x.innerText.includes('Editar fotos'))`));
  await reader.shot("05-galeria-publica");
  const src = await reader.evaluate(`document.querySelectorAll('${GALLERY} img')[0].getAttribute('src')`);
  const res = await fetch(src);
  check("GET da foto sem login: 200, image/png e nosniff", res.status === 200 && res.headers.get("content-type") === "image/png" && res.headers.get("x-content-type-options") === "nosniff");
  const noLogin = await fetch(`${stack.serverUrl}/about/photos`, { method: "POST", body: new FormData() });
  check("enviar foto sem login é recusado (401)", noLogin.status === 401);

  console.log("Teto de 12 fotos, no servidor");
  const sendOne = (n) => evaluate(`(async () => { const bytes = Uint8Array.from(atob('${RED.toString("base64")}'), (c) => c.charCodeAt(0)); const form = new FormData(); form.append('file', new File([bytes], 'extra-${n}.png', { type: 'image/png' })); const r = await fetch('${stack.serverUrl}/about/photos', { method: 'POST', body: form, credentials: 'include' }); return r.status; })()`);
  for (let n = 3; n <= 12; n += 1) {
    await sendOne(n);
  }
  check("D1: 12 fotos", photos().length === 12);
  check("a 13ª é recusada pelo servidor (409), nada novo no D1", (await sendOne(13)) === 409 && photos().length === 12);

  console.log("Remover: pede confirmação e remove de verdade");
  await go("/", hasText("Fora do código"));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Editar fotos').click()`);
  check("com 12 fotos o botão Adicionar fotos fica desativado", await waitFor(`[...document.querySelectorAll('${EDITOR} button')].find((x) => x.innerText.trim() === 'Adicionar fotos')?.disabled === true`));
  await b.evaluate(`document.querySelector('${EDITOR}').scrollIntoView({ block: 'center' })`);
  await shot("06-editor-no-teto");
  const doomed = photos()[0];
  const doomedKey = withD1((db) => db.prepare("select key from about_media where id = ?").get(doomed.id).key);
  await evaluate(`[...document.querySelectorAll('${EDITOR} [data-testid=about-photo-row]')][0].querySelector('button:not([disabled]):not([aria-label])')?.click()`);
  check("Remover pede confirmação com o nome da foto", await waitFor(`!!document.querySelector('${EDITOR} button[data-agent-confirm*="${doomed.name}"]')`));
  await evaluate(`document.querySelector('${EDITOR} button[data-agent-confirm*="${doomed.name}"]').click()`);
  check("D1: a foto foi removida (11 restam)", Boolean(await until(() => photos().length === 11 && !photos().some((p) => p.id === doomed.id))));
  check("o arquivo removido deixa de existir para o leitor (404)", Boolean(await until(async () => false, 0)) || (await fetch(`${stack.serverUrl}/attachments/${doomedKey}`)).status === 404);

  check("sem exceções não tratadas no console", b.consoleErrors.length === 0 && reader.consoleErrors.length === 0);
} finally {
  if (b && author) {
    for (const photo of photos()) {
      await b
        .evaluate(`fetch('${stack.serverUrl}/trpc/about.removePhoto?batch=1', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ 0: { id: '${photo.id}' } }) }).then((r) => r.status)`)
        .catch(() => undefined);
    }
  }
  reader?.close();
  b?.close();
  withD1((db) => db.prepare("delete from about_media where created_at >= ?").run(RUN_START));
  rmSync(scratch, { recursive: true, force: true });
  removeAuthor(author);
  await stack.stop();
}
