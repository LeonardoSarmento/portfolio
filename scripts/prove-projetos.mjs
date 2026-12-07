#!/usr/bin/env node
// Proof for the projects flow (docs: Padrões → Git e entrega → Como provar).
// Starts the web app, drives it in a headless browser (Chrome DevTools Protocol), mocks only the
// `contact.send` HTTP call (the real server needs a Cloudflare profile) and writes screenshots to
// proof/projetos/. It prints what it verified; open each PNG before claiming "done".
//
//   node scripts/prove-projetos.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const BASE = "http://localhost:3001";
const OUT = "proof/projetos";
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
    `--user-data-dir=${join(tmpdir(), `prove-projetos-${port}`)}`,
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

  for (const [name, w, h, mobile] of [["desktop", 1280, 800, false], ["mobile", 390, 844, true]]) {
    await viewport(w, h, mobile);
    console.log(`Posts continuam funcionando (${name})`);
    await go("/", hasText("Olá, mundo"));
    check("home lista os posts", (await text()).includes("Olá, mundo"));
    if (!mobile) {await shot(`0-posts-home-${name}`);}
    if (!mobile) {
      await go("/?label=novidades", hasText("Olá, mundo"));
      check("filtro por label", !(await text()).includes("Por que TanStack"));
      await shot(`0-posts-label-${name}`);
      await go("/posts/hello-world", hasText("O que você vai encontrar"));
      check("post abre com tabela", (await text()).includes("TanStack Start"));
      await shot(`0-posts-leitura-${name}`);
      await sleep(1500); // let React hydrate and register the hotkeys
      for (const type of ["keyDown", "keyUp"]) {
        await send("Input.dispatchKeyEvent", { type, key: "k", code: "KeyK", windowsVirtualKeyCode: 75, text: type === "keyDown" ? "k" : undefined });
      }
      await sleep(800);
      const afterK = await evaluate(`location.pathname`);
      console.log("  caminho depois do K:", afterK);
      check("K abre o post mais novo", afterK.startsWith("/posts/") && afterK === "/posts/por-que-tanstack");
    }
    if (mobile) {
      await go("/", hasText("Olá, mundo"));
      check("header leva a Projetos no celular", await evaluate(`!!document.querySelector('nav[aria-label="Principal"] a[href="/projetos"]')`));
    }
    console.log(`Lista (${name})`);
    await go("/projetos", hasText("Um DataTable"));
    const list = await text();
    check("lista mostra os 7 projetos importados", list.includes("Um DataTable") && list.includes("Vários jogos"));
    check("lista com 7 projetos", (await evaluate(`document.querySelectorAll('a[href^="/projetos/"]').length`)) >= 7);
    check("mostra a stack", list.includes("Tanstack"));
    check("sem link javascript:", !(await evaluate(`!!document.querySelector('a[href^="javascript:"]')`)));
    if (mobile) {
      check(
        "no celular a leitura não aparece junto da lista",
        await evaluate(`document.querySelector('main').offsetParent === null`),
      );
      check(
        "sem rolagem horizontal",
        await evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`),
      );
    }
    await shot(`1-lista-${name}`);

    console.log(`Detalhe (${name})`);
    await go("/projetos/data-table", hasText("Ver o código"));
    const detail = await text();
    check("corpo do projeto renderizado", detail.includes("Bibliotecas Usadas") && detail.includes("DataTable"));
    check("botão Ver o código e demonstração", detail.includes("Ver o código") && detail.includes("Ver a demonstração"));
    check(
      "links externos seguros",
      await evaluate(
        `[...document.querySelectorAll('a[target=_blank]')].every((a) => a.rel.includes('noreferrer'))`,
      ),
    );
    if (mobile) {
      check(
        "no celular só a leitura aparece, com voltar",
        detail.includes("← Projetos") && !detail.includes("Vários jogos"),
      );
      check("nenhum texto cortado à direita no detalhe", await textFits());
      check(
        "sem rolagem horizontal no detalhe",
        await evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`),
      );
    }
    await shot(`2-detalhe-${name}`);

    console.log(`404 (${name})`);
    await go("/projetos/nao-existe", hasText("Projeto não encontrado"));
    check("slug inexistente mostra o 404 em português", (await text()).includes("Projeto não encontrado"));
    await shot(`3-nao-encontrado-${name}`);
  }

  check("sem exceções no console", consoleErrors.length === 0);
  ws.close();
} finally {
  cleanup();
}
