#!/usr/bin/env node
// Visual critique loop: keeps the previous captures as "antes", re-runs `prove-telas` for the new
// ones ("depois") and writes proof/critica/index.html + manifest.json: antes | depois | alvo, per
// screen. "Alvo" is the board of the prototype exported as proof/alvo/<NN>-*.png (optional: the
// canvas is private, so export the boards you want judged). The critic agent (.claude/agents/
// critico-visual.md) reads the manifest and the images and scores each screen.
//
//   node scripts/critica-visual.mjs            (runs prove-telas, needs the local stack)
//   node scripts/critica-visual.mjs --no-run   (only rebuilds the report from what is on disk)
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const DEPOIS = "proof/telas";
const ANTES = "proof/critica/antes";
const ALVO = "proof/alvo";
const OUT = "proof/critica";
mkdirSync(OUT, { recursive: true });

if (!process.argv.includes("--no-run")) {
  if (existsSync(DEPOIS)) {
    rmSync(ANTES, { recursive: true, force: true });
    cpSync(DEPOIS, ANTES, { recursive: true });
  }
  const run = spawnSync(process.execPath, ["scripts/prove-telas.mjs"], { stdio: "inherit" });
  if (run.status !== 0) {
    console.error("prove-telas falhou: a crítica visual não roda sobre uma prova quebrada.");
    process.exit(run.status ?? 1);
  }
}

const pngs = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).sort() : []);
const board = (file) => /^(\d+)/.exec(file)?.[1];
const alvos = pngs(ALVO);
const antes = new Set(pngs(ANTES));

const screens = pngs(DEPOIS).map((file) => {
  const n = board(file);
  const alvo = n ? alvos.find((a) => board(a) === n && a.includes("celular") === file.includes("celular")) : undefined;
  return {
    file,
    board: n ?? null,
    depois: `${DEPOIS}/${file}`,
    antes: antes.has(file) ? `${ANTES}/${file}` : null,
    alvo: alvo ? `${ALVO}/${alvo}` : null,
  };
});
writeFileSync(`${OUT}/manifest.json`, `${JSON.stringify(screens, null, 2)}\n`);

const cell = (title, src) =>
  `<figure><figcaption>${title}</figcaption>${src ? `<img loading="lazy" src="../../${src}" alt="${title}">` : "<div class=none>sem imagem</div>"}</figure>`;
writeFileSync(
  `${OUT}/index.html`,
  `<!doctype html><meta charset="utf-8"><title>Crítica visual</title>
<style>body{background:#0a0a0a;color:#fafafa;font:14px system-ui;margin:24px}section{margin:0 0 40px}h2{font-size:15px}
.row{display:flex;gap:12px;align-items:flex-start}figure{margin:0;flex:1;min-width:0}figcaption{color:#a3a3a3;margin-bottom:6px}
img{width:100%;border:1px solid #262626}.none{border:1px dashed #404040;padding:40px;color:#737373;text-align:center}</style>
<h1>Crítica visual: antes · depois · alvo</h1>
${screens.map((s) => `<section><h2>${s.file}${s.board ? ` (prancha ${s.board})` : ""}</h2><div class=row>${cell("antes", s.antes)}${cell("depois", s.depois)}${cell("alvo", s.alvo)}</div></section>`).join("\n")}`,
);
console.log(`${screens.length} telas; com alvo: ${screens.filter((s) => s.alvo).length}; com antes: ${screens.filter((s) => s.antes).length}`);
console.log(`Relatório: ${OUT}/index.html  ·  Manifesto: ${OUT}/manifest.json`);
console.log("Próximo passo: peça ao agente critico-visual para julgar o manifesto.");
