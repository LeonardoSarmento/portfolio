#!/usr/bin/env node
// Proof for the login (sign-up closed) flow (docs: Padrões → Git e entrega → Como provar).
// Starts the web app and drives it in a headless browser (Chrome DevTools Protocol). Nothing is
// mocked: the login page makes no server call. Writes screenshots to proof/login/. It prints what it verified; open each PNG before claiming "done".
//
//   node scripts/prove-login.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const BASE = "http://localhost:3001";
const OUT = "proof/login";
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
    `--user-data-dir=${join(tmpdir(), `prove-login-${port}`)}`,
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
      consoleErrors.push(message.params.exceptionDetails.text + " " + JSON.stringify(message.params.exceptionDetails.exception?.description ?? "").slice(0, 300));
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

  await viewport(1280, 800, false);
  console.log("Login abre em 'entrar', sem convite ao cadastro");
  await go("/login", hasText("Sign In"));
  const login = await text();
  check("mostra o formulário de entrada", login.includes("Sign In"));
  check("não oferece 'Sign Up' nem 'Need an account'", !login.includes("Sign Up") && !login.includes("Need an account"));
  check("não mostra o campo de nome do cadastro", !(await evaluate(`!!document.querySelector('input[name=name]')`)));
  check("a URL continua /login (sem ?cadastro=false)", (await evaluate(`location.pathname + location.search`)) === "/login");
  await shot("1-login-sem-cadastro");

  console.log("Cadastro só aparece na janela de bootstrap (?cadastro)");
  await go("/login?cadastro", hasText("Already have an account"));
  check("com ?cadastro a tela abre no formulário de cadastro", (await text()).includes("Already have an account"));
  check("o formulário de cadastro tem o campo de nome", await evaluate(`!!document.querySelector('input[name=name]')`));
  await shot("2-login-bootstrap");

  console.log("Navegar entre /login e /login?cadastro sem recarregar a página");
  await go("/login", hasText("Welcome Back"));
  await evaluate(`(() => { window.__marker = 1; history.pushState({}, '', '/login?cadastro'); window.dispatchEvent(new PopStateEvent('popstate')); })()`);
  await sleep(800);
  check("trocou para o cadastro na mesma página", (await text()).includes("Create Account") && (await evaluate(`window.__marker === 1`)));
  await evaluate(`(() => { history.pushState({}, '', '/login'); window.dispatchEvent(new PopStateEvent('popstate')); })()`);
  await sleep(800);
  check("voltou para a entrada na mesma página", (await text()).includes("Welcome Back") && (await evaluate(`window.__marker === 1`)));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/login", hasText("Sign In"));
  check("login no celular sem 'Sign Up'", !(await text()).includes("Sign Up"));
  check("sem rolagem horizontal", await evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`));
  await shot("3-login-celular");

  if (consoleErrors.length) { console.log("  exceções:", consoleErrors); }
  check("sem exceções no console", consoleErrors.length === 0);
  ws.close();
} finally {
  cleanup();
}
