// Contact sheet: one row of captures per screen, so a whole size can be reviewed in one look.
//   node scripts/lib/folha.mjs <size> [width-per-cell=360]   ->  proof/responsivo/folha-<size>-<n>.png
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../../node_modules/.pnpm/sharp@0.35.6_@types+node@26.6.11/node_modules/sharp");
const [size, cell = "360"] = process.argv.slice(2);
const dir = "proof/responsivo";
const files = readdirSync(dir).filter((f) => f.endsWith(`--${size}.png`)).sort();
const W = Number(cell);
const H = Math.round(W * 1.9);
const perSheet = Math.max(1, Math.floor(2800 / W));
for (let s = 0; s * perSheet < files.length; s += 1) {
  const group = files.slice(s * perSheet, (s + 1) * perSheet);
  const tiles = await Promise.all(group.map(async (f, i) => ({
    input: await sharp(`${dir}/${f}`).resize({ width: W, height: H, fit: "inside", position: "top" }).extend({ right: 6, background: "#888" }).toBuffer(),
    left: i * (W + 6), top: 0,
  })));
  await sharp({ create: { width: group.length * (W + 6), height: H, channels: 3, background: "#888" } }).composite(tiles).png().toFile(`${dir}/folha-${size}-${s + 1}.png`);
  console.log(group.join(" "));
}
