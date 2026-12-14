// A headless Edge/Chrome driven over the DevTools protocol, plus the small helpers every proof uses.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const BROWSER =
  process.env.EDGE_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

/** Browser-side predicate (as source text) that is true once the page shows `t`. */
export const hasText = (t) => `() => document.body.innerText.includes(${JSON.stringify(t)})`;

/** Prints one verification and fails the run if it did not hold. */
export const check = (label, ok) => {
  console.log(`${ok ? "OK   " : "FALHA"} ${label}`);
  if (!ok) {
    process.exitCode = 1;
  }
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

/** `firstVisit: true` keeps the phone tips (boards 48-49) pending; otherwise they count as already seen. */
export async function openBrowser({ baseUrl, outDir, name, firstVisit = false, splash = false }) {
  mkdirSync(outDir, { recursive: true });
  const port = 9500 + Math.floor(Math.random() * 400);
  const process_ = spawn(
    BROWSER,
    [
      "--headless=new",
      "--disable-gpu",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${join(tmpdir(), `prove-${name}-${port}`)}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const targets = await (await waitFor(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(targets.find((target) => target.type === "page" && target.url === "about:blank")?.webSocketDebuggerUrl ?? targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve) => {
    ws.onopen = resolve;
  });

  let nextId = 0;
  const pending = new Map();
  const consoleErrors = [];
  const consoleMessages = [];
  // Native dialogs (window.confirm): remember what they said, answer as `dialog.accept` says.
  const dialog = { accept: false, messages: [] };
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    } else if (message.method === "Page.javascriptDialogOpening") {
      dialog.messages.push(message.params.message);
      void send("Page.handleJavaScriptDialog", { accept: dialog.accept });
    } else if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
      // React reports hydration mismatches and invalid props here, not as exceptions.
      consoleMessages.push(
        `${message.params.type}: ${message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" ").slice(0, 2500)}`,
      );
    } else if (message.method === "Runtime.exceptionThrown") {
      const details = message.params.exceptionDetails;
      const text = `${details.text} ${String(details.exception?.description ?? "").slice(0, 1800)}`;
      // A browser extension (Edge's sidebar, for one) throws this inside the page's context; it is not the app's.
      if (!text.includes("Receiving end does not exist")) {
        consoleErrors.push(text);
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
  await send("Page.enable");
  await send("Runtime.enable");
  // The welcome envelope (`splash: true` keeps it pending) and, unless `firstVisit`, the phone tips count as seen.
  const seen = [...(splash ? [] : ["splash"]), ...(firstVisit ? [] : ["tips", "install"])];
  if (seen.length > 0) {
    await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `try { ${seen.map((key) => `localStorage.setItem("seen:${key}", "1");`).join(" ")} } catch {}`,
    });
  }

  return {
    send,
    evaluate,
    consoleErrors,
    consoleMessages,
    dialog,
    /** Types text into whatever has focus, the way an input method would (reaches contenteditable). */
    insertText: (text) => send("Input.insertText", { text }),
    /** A real key press (down and up), e.g. press("Enter"). Special keys carry their virtual key code, or Chrome ignores them (Esc on a dialog, for one). */
    async press(key, code = key) {
      const KEYS = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46 };
      for (const type of ["keyDown", "keyUp"]) {
        await send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: KEYS[key] ?? 0 });
      }
    },
    text: () => evaluate(`document.body.innerText`),
    viewport: (width, height, mobile) =>
      send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }),
    async shot(file) {
      const result = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(outDir, `${file}.png`), Buffer.from(result.result.data, "base64"));
      console.log(`  captura: ${outDir}/${file}.png`);
    },
    async go(path, ready) {
      await send("Page.navigate", { url: `${baseUrl}${path}` });
      for (let i = 0; i < 80; i += 1) {
        // In dev, Vite injects the CSS from JS after the server-rendered HTML is already on screen,
        // so a page is only "ready" once its styles exist too (else layout checks run unstyled).
        const styled = await evaluate(
          `document.readyState === 'complete' && document.styleSheets.length > 0`,
        );
        // Hydrated = React attached its handlers to a link (a click before that is a full page load).
        const hydrated = await evaluate(
          `(() => { const el = document.querySelector('a, button'); return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps')); })()`,
        );
        if (styled && hydrated && (await evaluate(`(${ready})()`))) {
          // The shortcut and search panels are separate files fetched once the page is idle (Deferred): a proof that presses a
          // key right after the page appears waits for them, as a person would not. Soft: a page without them is fine.
          for (let j = 0; j < 100; j += 1) {
            if (await evaluate(`document.documentElement.dataset.panels === 'ready'`)) {
              break;
            }
            await sleep(150);
          }
          await sleep(300);
          return;
        }
        await sleep(250);
      }
      const seen = String(await evaluate(`document.body?.innerText ?? ''`)).replaceAll(/\s+/g, " ");
      throw new Error(`Timeout em ${path}. A página mostrava: "${seen.slice(0, 200)}"`);
    },
    /** Types into a React-controlled input/textarea (plain `.value =` would not reach React). */
    fill: (id, value) =>
      evaluate(`(() => {
        const el = document.getElementById(${JSON.stringify(id)});
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
      })()`),
    /** Clicks the first button/link whose visible text contains `label`. */
    clickText: (label) =>
      evaluate(`(() => {
        const el = [...document.querySelectorAll('button, a')].find((x) => x.offsetParent && x.textContent.includes(${JSON.stringify(label)}));
        if (!el) { return false; }
        el.click();
        return true;
      })()`),
    /** Clicks the control named by its aria-label (icon-only buttons have no text to find). */
    clickLabel: (label) =>
      evaluate(`(() => {
        const el = document.querySelector('[aria-label=${JSON.stringify(label)}]');
        if (!el) { return false; }
        el.click();
        return true;
      })()`),
    /** Polls the page text until it contains `t`. */
    async waitText(t, ms = 15_000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (String(await evaluate(`document.body.innerText`)).includes(t)) {
          return true;
        }
        await sleep(250);
      }
      return false;
    },
    /** Polls a browser-side expression until it is truthy (e.g. the URL changed). */
    async waitFor(expression, ms = 15_000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await evaluate(expression)) {
          return true;
        }
        await sleep(250);
      }
      return false;
    },
    clearCookies: () => send("Network.clearBrowserCookies"),
    /** Visible width, not innerWidth: mobile emulation widens innerWidth to the content. */
    noHScroll: () =>
      evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`),
    textFits: () =>
      evaluate(`(() => {
        const bad = [...document.querySelectorAll('main p, main h1, main h2, main h3, main li, main a, ul li, ul a, ul div')]
          .filter((el) => !el.closest('pre') && !el.closest('nav') && el.offsetParent)
          .filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1);
        return bad.length === 0;
      })()`),
    close() {
      ws.close();
      process_.kill();
    },
  };
}
