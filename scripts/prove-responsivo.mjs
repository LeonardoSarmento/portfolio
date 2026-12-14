#!/usr/bin/env node
// Every screen in the sizes of real devices (iPhone, iPad, laptop, desktop): captures + objective checks
// (no horizontal scroll, nothing sticking out of the viewport, nothing under 44px that is a tap target on touch sizes
// is NOT checked here). Output: proof/responsivo/<tela>--<tamanho>.png and a list of problems.
//
//   node scripts/prove-responsivo.mjs                 (all sizes, all screens)
//   SIZES=ipad-mini,iphone-14 SCREENS=sobre node scripts/prove-responsivo.mjs
//   PROVE_WEB_URL=http://localhost:3101 ...           (use a stack that is already running; author screens need a fresh stack)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const SIZES = {
  "iphone-se": [375, 667, true],
  "iphone-14": [390, 844, true],
  "iphone-max": [430, 932, true],
  "ipad-mini": [768, 1024, true],
  "ipad-air": [820, 1180, true],
  "ipad-land": [1024, 768, true],
  "ipad-pro": [1024, 1366, true],
  laptop: [1280, 800, false],
  desktop: [1440, 900, false],
  "desktop-hd": [1920, 1080, false],
};
const PUBLIC = {
  sobre: "/",
  posts: "/posts",
  post: "/posts/wordle",
  projetos: "/projetos",
  projeto: "/projetos/data-table",
  contato: "/contato",
  arquivo: "/arquivo",
  curriculo: "/curriculo",
  login: "/login",
  "404": "/posts/nao-existe",
  estados: "/design/estados",
  graficos: "/design/graficos",
  "pior-caso": "/design/pior-caso",
};
const AUTHOR = {
  painel: "/dashboard",
  analises: "/analytics",
  rascunhos: "/rascunhos",
  escrever: "/escrever",
  mensagens: "/mensagens",
  configuracoes: "/configuracoes",
};
const only = (env, all) => (process.env[env] ? process.env[env].split(",") : Object.keys(all));
const sizes = only("SIZES", SIZES);
const screens = only("SCREENS", { ...PUBLIC, ...AUTHOR });

// What counts as broken, measured in the page: the document scrolls sideways, or a visible box ends past the viewport.
const PROBE = `(() => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  if (document.documentElement.scrollWidth > vw + 1) out.push('rolagem horizontal: scrollWidth ' + document.documentElement.scrollWidth + ' > ' + vw);
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
    if (el.closest('[aria-hidden=true], dialog:not([open]), svg, pre, [data-ambient], .no-scrollbar, [style*="overflow"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // Boxes inside a scroller are meant to extend past it.
    let p = el.parentElement, scrolled = false;
    while (p && p !== document.body) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowX) && p.scrollWidth > p.clientWidth + 1) { scrolled = true; break; } p = p.parentElement; }
    if (scrolled) continue;
    if (r.right > vw + 2 || r.left < -2) {
      const name = el.tagName.toLowerCase() + (el.getAttribute('aria-label') ? '[' + el.getAttribute('aria-label') + ']' : '') + '.' + String(el.className).slice(0, 60);
      if (!seen.has(name)) { seen.add(name); out.push('fora da tela: ' + name + ' (' + Math.round(r.left) + '..' + Math.round(r.right) + ' de ' + vw + ')'); }
    }
  }
  return out.slice(0, 8);
})()`;

authorEmail();
const wantsAuthor = screens.some((s) => s in AUTHOR);
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}`);
let author;
let b;
const problems = [];
try {
  if (wantsAuthor) author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/responsivo", name: "responsivo" });
  const run = async (group, loggedIn) => {
    for (const size of sizes) {
      const [w, h, mobile] = SIZES[size];
      await b.viewport(w, h, mobile);
      for (const name of screens.filter((s) => s in group)) {
        try {
          await b.go(group[name], "() => document.body.innerText.length > 40");
          await sleep(900);
          const found = await b.evaluate(PROBE);
          await b.shot(`${name}--${size}`);
          for (const f of found) problems.push(`${name} @ ${size} (${w}px): ${f}`);
        } catch (error) {
          problems.push(`${name} @ ${size}: ${error.message}`);
        }
      }
    }
  };
  await run(PUBLIC, false);
  if (wantsAuthor) {
    await b.viewport(1360, 900, false);
    await loginThroughTheScreen(b, author);
    await sleep(800);
    await run(AUTHOR, true);
  }
} finally {
  b?.close();
  removeAuthor(author);
  await stack.stop();
}
console.log(`\n${problems.length} problema(s)`);
for (const p of problems) console.log(` - ${p}`);
process.exitCode = problems.length ? 1 : 0;
