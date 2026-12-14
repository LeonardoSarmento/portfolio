// The Markdown posts in apps/web/src/content/posts: the seed of the local D1 and the source of the
// import into a real one.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const POSTS_DIR = "apps/web/src/content/posts";

/** Front matter is one `key: value` per line; `labels` is `[a, b]`. */
function parse(file) {
  const raw = readFileSync(join(POSTS_DIR, file), "utf8").replaceAll("\r\n", "\n");
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw);
  const meta = {};
  for (const line of (match?.[1] ?? "").split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) {
      meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  const labels = (meta.labels ?? "")
    .replaceAll(/^\[|\]$/g, "")
    .split(",")
    .map((label) => label.trim().toLowerCase())
    .filter(Boolean);
  // Noon UTC of the front-matter day, so the date never shifts with the time zone.
  const publishedAt = Date.parse(`${meta.date}T12:00:00Z`);
  if (!meta.subject || Number.isNaN(publishedAt)) {
    throw new Error(`Front matter incompleto em ${file}`);
  }
  return {
    slug: file.replace(/\.md$/, ""),
    subject: meta.subject,
    body: (match?.[2] ?? raw).trim(),
    labels,
    publishedAt,
  };
}

export function readPostFiles() {
  return readdirSync(POSTS_DIR)
    .filter((name) => name.endsWith(".md"))
    .map((name) => parse(name));
}
