#!/usr/bin/env node
// Proof for the posts reading flow (docs: Padrões → Git e entrega → Como provar).
// Starts the web app, drives it in a headless browser (Chrome DevTools Protocol), mocks only the
// `contact.send` HTTP call (the real server needs a Cloudflare profile) and writes screenshots to
// proof/posts/. It prints what it verified; open each PNG before claiming "done".
//
//   node scripts/prove-posts.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const BASE = "http://localhost:3001";
const OUT = "proof/posts";
const BROWSER =
  process.env.EDGE_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
mkdirSync(OUT, { recursive: true });

const web = spawn("pnpm", ["web:dev"], { shell: true, stdio: "ignore" });
const port = 9500 + Math.floor(Math.random() * 400);
const browser = spawn(
  BROWSER,
  [
    "--headless=new",
    "--disable-gpu",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(tmpdir(), `prove-posts-${port}`)}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

// Browser-side predicate (as source text) that is true once the page shows `t`.
const hasText = (t) => `() => document.body.innerText.includes(${JSON.stringify(t)})`;

const check = (label, ok) => {
  console.log(`${ok ? "OK   " : "FALHA"} ${label}`);
  if (!ok) {
    process.exitCode = 1;
  }
};

const cleanup = () => {
  browser.kill();
  spawn("taskkill", ["/pid", String(web.pid), "/t", "/f"], { stdio: "ignore" });
};

async function waitFor(url, tries = 120) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return response;
      }
    } catch {
      // not up yet
    }
    await sleep(500);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

try {
  await waitFor(BASE);
  const targets = await (await waitFor(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve) => {
    ws.onopen = resolve;
  });

  let nextId = 0;
  const pending = new Map();
  const handlers = [];
  const consoleErrors = [];
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    } else {
      for (const handler of handlers) {
        handler(message);
      }
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const id = (nextId += 1);
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) =>
    (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result
      .result.value;

  handlers.push((message) => {
    if (message.method === "Runtime.exceptionThrown") {
      consoleErrors.push(message.params.exceptionDetails.text);
    }
  });
  await send("Page.enable");
  await send("Runtime.enable");
  const text = () => evaluate(`document.body.innerText`);
  const shot = async (name) => {
    const result = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(result.result.data, "base64"));
    console.log(`  captura: ${OUT}/${name}.png`);
  };
  const viewport = (width, height, mobile) =>
    send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  const go = async (path, ready) => {
    await send("Page.navigate", { url: `${BASE}${path}` });
    for (let i = 0; i < 60; i += 1) {
      if (await evaluate(`(${ready})()`)) {
        await sleep(400);
        return;
      }
      await sleep(250);
    }
    throw new Error(`Timeout em ${path}`);
  };

  const textFits = () =>
    evaluate(`(() => {
      const bad = [...document.querySelectorAll('main p, main h1, main h2, main h3, main li, main a, ul li, ul a, ul div')]
        .filter((el) => !el.closest('pre') && !el.closest('nav') && el.offsetParent)
        .filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1);
      return bad.length === 0;
    })()`);
  const noHScroll = () => evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`);
  const mainHidden = () => evaluate(`document.querySelector('main').offsetParent === null`);
  const listVisible = () => evaluate(`!!document.querySelector('ul')?.offsetParent`);

  // ---- phone ----
  await viewport(390, 844, true);
  console.log("Celular: lista");
  await go("/", hasText("Por que escolhi"));
  check("mostra a lista de posts", (await text()).includes("Wordle"));
  check("a leitura não aparece junto da lista", await mainHidden());
  check("chips de label visíveis", await evaluate(`!!document.querySelector('nav[aria-label=Labels]')?.offsetParent`));
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("1-lista-celular");

  console.log("Celular: filtro por label");
  await evaluate(`[...document.querySelectorAll('nav[aria-label=Labels] a')].find((a) => a.textContent === 'games').click()`);
  await sleep(800);
  check("URL com label=games", (await evaluate(`location.search`)).includes("label=games"));
  check("só posts de games", !(await text()).includes("Por que escolhi") && (await text()).includes("Wordle"));
  await shot("2-filtro-games-celular");

  console.log("Celular: leitura");
  await go("/posts/wordle", hasText("← Caixa de entrada"));
  const reading = await text();
  check("só a leitura aparece, com voltar", reading.includes("← Caixa de entrada") && !reading.includes("Por que escolhi"));
  check("lista oculta", !(await listVisible()));
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("3-leitura-celular");

  console.log("Celular: post longo com código");
  await go("/posts/configurando-i18n", hasText("← Caixa de entrada"));
  check("sem rolagem horizontal no post longo", await noHScroll());
  check("nenhum texto do post cortado à direita", await textFits());
  await shot("4-post-longo-celular");

  console.log("Celular estreito (320 px)");
  await viewport(320, 640, true);
  await go("/posts/configurando-i18n", hasText("← Caixa de entrada"));
  check("sem rolagem horizontal a 320 px", await noHScroll());
  check("nenhum texto cortado a 320 px", await textFits());
  await shot("4b-post-320px");
  await viewport(390, 844, true);

  console.log("Celular: chip ativo");
  await go("/?label=games", hasText("Wordle"));
  check(
    "só o chip games está ativo (não o Todos)",
    await evaluate(`(() => {
      const on = [...document.querySelectorAll('nav[aria-label=Labels] a')].filter((a) => a.dataset.status === 'active').map((a) => a.textContent);
      return on.length === 1 && on[0] === 'games';
    })()`),
  );
  await shot("2b-chip-ativo");

  console.log("Celular: 404");
  await go("/posts/nao-existe", hasText("Post não encontrado"));
  check("404 em português com voltar", (await text()).includes("← Caixa de entrada"));
  await shot("5-nao-encontrado-celular");

  // ---- desktop ----
  await viewport(1280, 800, false);
  console.log("Desktop: continua em três colunas");
  await go("/posts/wordle", hasText("Wordle"));
  check("lista e leitura juntas", (await listVisible()) && !(await mainHidden()));
  check("sem link de voltar visível", !(await evaluate(`[...document.querySelectorAll('a')].some((a) => a.textContent.includes('← Caixa') && a.offsetParent)`)));
  await shot("6-leitura-desktop");

  console.log("Desktop: label sem posts");
  await go("/?label=inexistente", hasText("Nenhum e-mail aqui"));
  check("estado vazio com 'Ver todos'", (await text()).includes("Ver todos"));
  await shot("7-vazio-desktop");

  console.log("Desktop: 404 mantém a lista");
  await go("/posts/nao-existe", hasText("Post não encontrado"));
  check("404 com a lista ao lado", (await text()).includes("Wordle"));
  await shot("8-nao-encontrado-desktop");

  console.log("Outras páginas: 404 geral em português");
  await go("/nao-existe", hasText("Página não encontrada"));
  check("404 geral", (await text()).includes("Página não encontrada"));

  check("sem exceções no console", consoleErrors.length === 0);
  ws.close();
} finally {
  cleanup();
}
