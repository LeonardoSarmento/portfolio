// Re-encodes the cover prints (content/covers/**) to what the screens need: at most 1000 px wide, JPEG q72 (mozjpeg), and
// writes the modern variants next to each one (`<slug>-480.avif`, `-480.webp`, `-960.avif`, `-960.webp`) that the cover
// <picture> offers to browsers (lib/covers.ts, components/ui/cover-image.tsx). Safe to repeat: a JPEG that is already small is
// left alone and variants are rewritten only when missing or older than the JPEG.
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const sharp = createRequire(import.meta.url)("../node_modules/.pnpm/sharp@0.35.6_@types+node@26.6.11/node_modules/sharp");
const root = "apps/web/src/content/covers";
sharp.cache(false);
/** The widths of the variants: a card on a phone (about 480 px of screen at 1x) and the reader's cover on a wide screen. */
const WIDTHS = [480, 960];
let before = 0;
let variants = 0;
let after = 0;
for (const kind of readdirSync(root)) {
  for (const file of readdirSync(join(root, kind)).filter((f) => f.endsWith(".jpg"))) {
    const path = join(root, kind, file);
    const size = statSync(path).size;
    before += size;
    const out = await sharp(path).resize({ width: 1000, withoutEnlargement: true }).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
    if (out.length < size * 0.9) {
      writeFileSync(path, out);
      after += out.length;
    } else {
      after += size;
    }
    const base = path.replace(/\.jpg$/, "");
    const mtime = statSync(path).mtimeMs;
    for (const width of WIDTHS) {
      for (const [ext, encode] of [
        ["avif", (img) => img.avif({ quality: 50, effort: 6 })],
        ["webp", (img) => img.webp({ quality: 72, effort: 6 })],
      ]) {
        const target = `${base}-${width}.${ext}`;
        if (existsSync(target) && statSync(target).mtimeMs >= mtime) {
          continue;
        }
        writeFileSync(target, await encode(sharp(path).resize({ width, withoutEnlargement: true })).toBuffer());
        variants += 1;
      }
    }
  }
}
console.log(`capas: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB, ${variants} variante(s) nova(s)`);
