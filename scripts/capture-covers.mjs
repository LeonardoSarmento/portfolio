#!/usr/bin/env node
// Makes the covers of posts and projects: a print (1280 x 640 JPEG) of the real thing each one is about, the
// demo on its own address or a screen of this site on the local stack. The files go to
// apps/web/src/content/covers/{posts,projects}/<slug>.jpg and lib/covers.ts picks them up by slug; a cover the
// author uploads in the editor still wins. Run it again to refresh them; open every JPEG before keeping it.
//
//   node scripts/capture-covers.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
//   node scripts/capture-covers.mjs jogos 2048 (only these slugs)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import { openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const OUT = "apps/web/src/content/covers";
const only = new Set(process.argv.slice(2));
const W = 1280;
const H = 640;

// `url` on the web; `local` is a path on this site (the local stack); `terminal` draws the post's own code block.
const TARGETS = [
  { kind: "projects", slug: "jogos", url: "https://games.leosarmento.com/" },
  { kind: "projects", slug: "dynamic-form", url: "https://dynamicform.leosarmento.com/" },
  { kind: "projects", slug: "data-table", url: "https://datatable.leosarmento.com/" },
  { kind: "projects", slug: "template-front-end", url: "https://template.leosarmento.com/" },
  { kind: "projects", slug: "roteamento", url: "https://routing.leosarmento.com/users" },
  { kind: "projects", slug: "tabela-com-url", url: "https://tables.leosarmento.com/table" },
  { kind: "projects", slug: "i18n-na-pratica", url: "https://i18n.leosarmento.com/" },
  { kind: "projects", slug: "portfolio", local: "/" },
  { kind: "posts", slug: "2048", url: "https://games.leosarmento.com/2048" },
  { kind: "posts", slug: "forca", url: "https://games.leosarmento.com/hangman" },
  { kind: "posts", slug: "campo-minado", url: "https://games.leosarmento.com/minesweeper" },
  { kind: "posts", slug: "cobrinha", url: "https://games.leosarmento.com/snake" },
  { kind: "posts", slug: "sudoku", url: "https://games.leosarmento.com/sudoku" },
  { kind: "posts", slug: "jogo-da-velha", url: "https://games.leosarmento.com/tic-tac-toe" },
  { kind: "posts", slug: "wordle", url: "https://games.leosarmento.com/wordle" },
  { kind: "posts", slug: "configurando-i18n", url: "https://i18n.leosarmento.com/config" },
  { kind: "posts", slug: "bem-vindo-ao-portfolio", local: "/projetos/jogos" },
  { kind: "posts", slug: "hello-world", local: "/posts" },
  { kind: "posts", slug: "por-que-tanstack", local: "/projetos" },
  { kind: "posts", slug: "duas-chaves-ssh-github", terminal: { file: "apps/web/src/content/posts/duas-chaves-ssh-github.md", pick: "IdentityFile", title: "~/.ssh/config" } },
];

const escapeHtml = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
/** The post's own code block (the one that has `pick`), drawn as a terminal window. */
function terminalPage({ file, pick, title }) {
  const blocks = [...readFileSync(file, "utf8").matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1].trimEnd());
  const code = blocks.find((block) => block.includes(pick));
  if (!code) {
    throw new Error(`Nenhum bloco com "${pick}" em ${file}`);
  }
  const lines = code.split("\n").map((line) => (line.startsWith("#") ? `<span class="c">${escapeHtml(line)}</span>` : /^(Host|HostName|User|IdentityFile)\b/.test(line) ? line.replace(/^(\w+)(.*)$/, (_, k, v) => `<span class="k">${k}</span><span class="v">${escapeHtml(v)}</span>`) : escapeHtml(line)));
  return `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;height:100%;background:radial-gradient(60% 80% at 80% 0%,#12351f,#0a0a0a 70%);font-family:ui-monospace,Consolas,monospace}
  .win{position:absolute;left:120px;right:120px;top:70px;bottom:70px;border:1px solid #2e2e2e;border-radius:14px;background:#0f0f0f;box-shadow:0 30px 80px rgba(0,0,0,.6);overflow:hidden}
  .bar{display:flex;align-items:center;gap:8px;height:44px;padding:0 18px;border-bottom:1px solid #262626;background:#141414;color:#a3a3a3;font-size:15px}
  .bar i{width:12px;height:12px;border-radius:50%;background:#3a3a3a}.bar b{margin-left:14px;font-weight:500}
  pre{margin:0;padding:22px 30px;font-size:19px;line-height:1.5;color:#e5e5e5;white-space:pre}
  .c{color:#6b7280}.k{color:#4ade80}.v{color:#e5e5e5}
  </style><div class="win"><div class="bar"><i></i><i></i><i></i><b>${escapeHtml(title)}</b></div><pre>${lines.join("\n")}</pre></div>`;
}

const targets = TARGETS.filter((t) => only.size === 0 || only.has(t.slug));
const stack = targets.some((t) => t.local) ? await startStack() : null;
const b = await openBrowser({ baseUrl: stack?.webUrl ?? "http://localhost", outDir: "proof/covers", name: "covers" });
try {
  await b.viewport(W, H, false);
  for (const t of targets) {
    const url = t.url ?? (t.local ? `${stack.webUrl}${t.local}` : `data:text/html;charset=utf-8,${encodeURIComponent(terminalPage(t.terminal))}`);
    await b.send("Page.navigate", { url });
    // The demos fade their titles in: wait for the entrance to finish, or the print catches them half drawn.
    await sleep(t.local ? 6000 : 9000);
    await b.evaluate("document.fonts.ready.then(() => true)");
    const shot = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
    mkdirSync(`${OUT}/${t.kind}`, { recursive: true });
    const bytes = Buffer.from(shot.result.data, "base64");
    writeFileSync(`${OUT}/${t.kind}/${t.slug}.jpg`, bytes);
    console.log(`${t.kind}/${t.slug}.jpg  ${Math.round(bytes.length / 1024)} KB  <- ${t.url ?? t.local ?? "terminal"}`);
  }
} finally {
  b.close();
  await stack?.stop();
}
