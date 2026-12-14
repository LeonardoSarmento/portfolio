// Lighthouse over the production build served by scripts/servir-build.mjs. Needs `lighthouse` and `chrome-launcher`
// resolvable from LH_DIR (a folder where they were installed). Prints the four scores per page, mobile and desktop.
//   LH_DIR=<dir> BASE=http://localhost:4400 PAGES=/,/posts node scripts/medir-lighthouse.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const require = createRequire(`${process.env.LH_DIR}/`);
const lighthouse = (await import(pathToFileURL(require.resolve("lighthouse")).href)).default;
const chromeLauncher = await import(pathToFileURL(require.resolve("chrome-launcher")).href);

const BASE = process.env.BASE ?? "http://localhost:4400";
const PAGES = (process.env.PAGES ?? "/,/posts,/posts/wordle,/projetos,/projetos/data-table,/contato,/arquivo,/curriculo,/login,/design/graficos").split(",");
const FORMS = (process.env.FORMS ?? "mobile,desktop").split(",");
const chrome = await chromeLauncher.launch({ chromePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", chromeFlags: ["--headless=new", "--no-sandbox"] });
const rows = [];
for (const form of FORMS) {
  for (const path of PAGES) {
    const { lhr } = await lighthouse(
      BASE + path,
      { port: chrome.port, output: "json", logLevel: "error" },
      form === "desktop"
        ? { extends: "lighthouse:default", settings: { formFactor: "desktop", screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }, throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 } } }
        : undefined,
    );
    const s = Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
    const a = lhr.audits;
    const row = { form, path, ...s, LCP: a["largest-contentful-paint"].displayValue, TBT: a["total-blocking-time"].displayValue, CLS: a["cumulative-layout-shift"].displayValue };
    const failing = Object.values(a).filter((x) => x.score !== null && x.score < 1 && x.scoreDisplayMode !== "informative" && x.scoreDisplayMode !== "notApplicable" && x.scoreDisplayMode !== "manual").map((x) => `${x.id}(${x.score})`);
    row.falhas = failing.join(" ");
    rows.push(row);
    console.log(JSON.stringify(row));
    writeFileSync(`${process.env.LH_OUT ?? "."}/lh-${form}-${path.replaceAll("/", "_") || "_"}.json`, JSON.stringify(lhr));
  }
}
await chrome.kill();
