import { describe, expect, it } from "vite-plus/test";

import { outlineOf, readingMinutes } from "./markdown-outline";

describe("outlineOf", () => {
  it("lists h2 and h3 with ids, and leaves out h1 and deeper headings", () => {
    const md = "# Título\n\n## Primeira\n\ntexto\n\n### Sub\n\n#### Fundo\n\n## Segunda seção";
    expect(outlineOf(md)).toEqual([
      { id: "primeira", text: "Primeira", depth: 2 },
      { id: "sub", text: "Sub", depth: 3 },
      { id: "segunda-secao", text: "Segunda seção", depth: 2 },
    ]);
  });

  it("ignores headings inside code fences and comments", () => {
    const md = "## Real\n\n```md\n## Falso\n```\n\n<!-- ## Comentado -->";
    expect(outlineOf(md).map((i) => i.text)).toEqual(["Real"]);
  });

  it("reads the text of a heading with inline code or emphasis", () => {
    expect(outlineOf("## Usando `useHotkey` e *mais*")[0]?.text).toBe("Usando useHotkey e mais");
  });

  it("is empty for a post without sections", () => {
    expect(outlineOf("só um parágrafo")).toEqual([]);
  });
});

describe("readingMinutes", () => {
  it("is at least one minute", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("curto")).toBe(1);
  });

  it("rounds words at 200 per minute", () => {
    expect(readingMinutes(Array.from({ length: 1000 }, () => "palavra").join(" "))).toBe(5);
    expect(readingMinutes(Array.from({ length: 500 }, () => "palavra").join(" "))).toBe(3);
  });

  it("does not count markup or comments as words", () => {
    const body = `<!-- ${"nota ".repeat(2000)} -->\n\n## ${"a ".repeat(10)}`;
    expect(readingMinutes(body)).toBe(1);
  });
});
