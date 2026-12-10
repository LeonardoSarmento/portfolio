#!/usr/bin/env node
// Renders every board of the prototype (design/prototipo/*.dc.html, copied from the private canvas)
// to proof/alvo/<NN>-<name>[-celular].png, the "alvo" that critica-visual.mjs compares with.
// Pictures hosted by the canvas (/_blob/…) are not in the repository, so covers and photos render
// empty; layout, type and color are what the critique judges.
//
//   node scripts/export-alvos.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { openBrowser } from "./lib/browser.mjs";

const ROOT = "design/prototipo";
const OUT = "proof/alvo";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json" };
const server = createServer((req, res) => {
  const file = join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!existsSync(file) || file.includes("..")) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const canvas = JSON.parse(readFileSync(`${ROOT}/canvas.json`, "utf8"));
mkdirSync(OUT, { recursive: true });
const b = await openBrowser({ baseUrl: base, outDir: OUT, name: "alvos" });
let done = 0;
try {
  for (const [file, meta] of Object.entries(canvas.boards)) {
    const stem = file.replace(".dc.html", "");
    const number = /^(\d+)\s*·/.exec(meta.title ?? "")?.[1];
    const phone = meta.page === "mobile";
    const name = `${number ?? "ds"}-${stem.toLowerCase()}${phone ? "-celular" : ""}`;
    await b.viewport(meta.w, meta.h, false);
    await b.send("Page.navigate", { url: `${base}/${file}` });
    await sleep(1800);
    await b.shot(name);
    done += 1;
  }
} finally {
  b.close();
  server.close();
}
console.log(`${done} pranchas exportadas para ${OUT}/`);
