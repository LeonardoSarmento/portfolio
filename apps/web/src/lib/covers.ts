// The prints that fill the covers of posts and projects (made by scripts/capture-covers.mjs: a photo of the
// demo each one is about). A cover the author sends through the editor wins; this is what shows when there
// is none. Vite turns each file into a hashed URL at build time, so a cover that does not exist is simply null.
const files = import.meta.glob("../content/covers/**/*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export function coverFor(kind: "posts" | "projects", slug: string): string | null {
  return files[`../content/covers/${kind}/${slug}.jpg`] ?? null;
}
