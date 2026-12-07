#!/usr/bin/env node
// Proof for the contact flow (docs: Padrões → Git e entrega → Como provar).
// Starts the web app, drives it in a headless browser (Chrome DevTools Protocol), mocks only the
// `contact.send` HTTP call (the real server needs a Cloudflare profile) and writes screenshots to
// proof/contato/. It prints what it verified; open each PNG before claiming "done".
//
//   node scripts/prove-contato.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const BASE = "http://localhost:3001";
const OUT = "proof/contato";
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
    `--user-data-dir=${join(tmpdir(), `prove-contato-${port}`)}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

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

  // Mock only contact.send; everything else goes to the real dev server.
  let mode = "ok";
  const sentBodies = [];
  handlers.push(async (message) => {
    if (message.method === "Runtime.exceptionThrown") {
      consoleErrors.push(message.params.exceptionDetails.text);
    }
    if (message.method !== "Fetch.requestPaused") {
      return;
    }
    const { requestId, request } = message.params;
    if (request.method === "OPTIONS") {
      await send("Fetch.fulfillRequest", {
        requestId,
        responseCode: 204,
        responseHeaders: [
          { name: "access-control-allow-origin", value: BASE },
          { name: "access-control-allow-credentials", value: "true" },
          { name: "access-control-allow-headers", value: "content-type,authorization" },
          { name: "access-control-allow-methods", value: "GET,POST,OPTIONS" },
        ],
      });
      return;
    }
    sentBodies.push(request.postData ?? "");
    const limited = mode === "429";
    const body = limited
      ? [
          {
            error: {
              message: "Muitas mensagens em pouco tempo. Tente de novo mais tarde.",
              code: -32_029,
              data: { code: "TOO_MANY_REQUESTS", httpStatus: 429, path: "contact.send" },
            },
          },
        ]
      : [{ result: { data: { ok: true } } }];
    await send("Fetch.fulfillRequest", {
      requestId,
      responseCode: limited ? 429 : 200,
      responseHeaders: [
        { name: "content-type", value: "application/json" },
        { name: "access-control-allow-origin", value: BASE },
        { name: "access-control-allow-credentials", value: "true" },
      ],
      body: Buffer.from(JSON.stringify(body)).toString("base64"),
    });
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Fetch.enable", {
    patterns: [{ urlPattern: "*contact.send*", requestStage: "Request" }],
  });

  const shot = async (name) => {
    const result = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(result.result.data, "base64"));
    console.log(`  captura: ${OUT}/${name}.png`);
  };
  const open = async () => {
    await send("Page.navigate", { url: `${BASE}/contato` });
    for (let i = 0; i < 60; i += 1) {
      // The form must exist AND be hydrated (React attached its handlers), or clicks do nothing.
      const hydrated = await evaluate(
        `(() => { const el = document.querySelector('form'); return !!el && Object.keys(el).some((key) => key.startsWith('__reactProps')); })()`,
      );
      if (hydrated) {
        await sleep(300);
        return;
      }
      await sleep(250);
    }
    throw new Error("O formulário não apareceu");
  };
  const fill = (id, value) =>
    evaluate(`(() => {
      const el = document.getElementById('${id}');
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  const clickSubmit = () => evaluate(`document.querySelector('button[type=submit]').click()`);
  const text = () => evaluate(`document.body.innerText`);
  const fillValid = async () => {
    await fill("name", "Ana Souza");
    await fill("email", "ana@example.com");
    await fill("subject", "Vamos conversar?");
    await fill("body", "Gostei do seu trabalho e queria conversar sobre um projeto.");
  };

  console.log("1. Formulário vazio");
  await open();
  await sleep(500);
  check("título 'Nova mensagem'", (await text()).includes("Nova mensagem"));
  check("link Contato no cabeçalho", (await text()).includes("Contato"));
  await shot("1-formulario");

  console.log("2. Enviar vazio mostra erros por campo");
  await clickSubmit();
  await sleep(800);
  const errors = await text();
  check(
    "erros de validação visíveis",
    errors.includes("Informe seu nome") && errors.includes("E-mail inválido"),
  );
  check("nada foi enviado ao servidor", sentBodies.length === 0);
  await shot("2-erros-de-validacao");

  console.log("3. Envio com sucesso");
  mode = "ok";
  await open();
  await fillValid();
  await clickSubmit();
  await sleep(1500);
  check("tela 'Mensagem enviada'", (await text()).includes("Mensagem enviada"));
  check(
    "enviou exatamente 1 chamada com os dados",
    sentBodies.length === 1 && sentBodies[0].includes("ana@example.com"),
  );
  await shot("3-mensagem-enviada");

  console.log("4. Limite de envios: o texto digitado é preservado");
  mode = "429";
  await open();
  await fillValid();
  await clickSubmit();
  await sleep(1500);
  const afterLimit = await text();
  check("aviso de limite visível", afterLimit.includes("Muitas mensagens"));
  check(
    "campos preservados",
    (await evaluate(`document.getElementById('body').value`)).includes("Gostei do seu trabalho"),
  );
  check("não mostrou 'Mensagem enviada'", !afterLimit.includes("Mensagem enviada"));
  await shot("4-limite-de-envios");

  check("sem exceções no console", consoleErrors.length === 0);
  ws.close();
} finally {
  cleanup();
}
