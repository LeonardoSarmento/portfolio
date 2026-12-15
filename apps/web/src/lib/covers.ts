// The prints that fill the covers of posts and projects (made by scripts/capture-covers.mjs: a photo of the
// demo each one is about). A cover the author sends through the editor wins; this is what shows when there
// is none. Vite turns each file into a hashed URL at build time, so a cover that does not exist is simply null.
const files = import.meta.glob("../content/covers/**/*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export function coverFor(kind: "posts" | "projects", slug: string): string | null {
  return files[`../content/covers/${kind}/${slug}.jpg`] ?? null;
}

// The modern encodings next to each print (made by scripts/otimizar-capas.mjs): `<slug>-480|640|960.avif|webp`.
const variants = import.meta.glob("../content/covers/**/*-{480,640,960}.{avif,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

type Source = { type: string; srcSet: string };
const TYPES: Record<"avif" | "webp", string> = { avif: "image/avif", webp: "image/webp" };

/** What a <picture> needs for a cover: AVIF then WebP candidates by width, found from the URL of the JPEG print. Null for a cover the author uploaded (no variants). */
export function coverVariants(jpegUrl: string): Array<Source> | null {
  const key = Object.keys(files).find((k) => files[k] === jpegUrl);
  if (!key) {
    return null;
  }
  const base = key.replace(/\.jpg$/, "");
  const sources = (["avif", "webp"] as const)
    .map((ext) => {
      const set = [480, 640, 960].map((width) => (variants[`${base}-${width}.${ext}`] ? `${variants[`${base}-${width}.${ext}`]} ${width}w` : null)).filter(Boolean);
      return set.length > 0 ? { type: TYPES[ext], srcSet: set.join(", ") } : null;
    })
    .filter((source): source is Source => source !== null);
  return sources.length > 0 ? sources : null;
}
