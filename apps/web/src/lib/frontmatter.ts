/** Splits a Markdown file into its `key: value` front matter and body. */
export function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  const meta: Record<string, string> = {};
  for (const line of (match?.[1] ?? "").split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) {meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();}
  }
  return { meta, body: (match?.[2] ?? raw).trim() };
}

/** Parses `[a, b, c]` into a list. */
export function parseList(value: string | undefined): Array<string> {
  return (value ?? "")
    .replaceAll(/^\[|\]$/g, "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
