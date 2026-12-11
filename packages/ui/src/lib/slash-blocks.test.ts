import { describe, expect, it } from "vite-plus/test";

import { survivesTheEditor, throughTheEditor } from "./markdown-fidelity";
import { SLASH_BLOCKS, filterBlocks, slashQuery } from "./slash-blocks";

describe("slashQuery", () => {
  it("opens only for a '/' that starts the line", () => {
    expect(slashQuery("/")).toBe("");
    expect(slashQuery("/ta")).toBe("ta");
    expect(slashQuery("/título")).toBe("título");
    expect(slashQuery("texto /ta")).toBeNull();
    expect(slashQuery("https://site.com/a")).toBeNull();
    expect(slashQuery("/a b")).toBeNull();
    expect(slashQuery("")).toBeNull();
  });
});

describe("filterBlocks", () => {
  it("lists every block for an empty query", () => {
    expect(filterBlocks("")).toHaveLength(SLASH_BLOCKS.length);
  });
  it("matches names and keywords without accents or case", () => {
    expect(filterBlocks("TA").map((b) => b.id)).toContain("table");
    expect(filterBlocks("titulo").map((b) => b.id)).toEqual(["heading2", "heading3"]);
    expect(filterBlocks("cod").map((b) => b.id)).toEqual(["code"]);
    expect(filterBlocks("zzz")).toEqual([]);
  });
});

describe("what the menu inserts survives the editor", () => {
  it.each([
    ["divider", "Antes\n\n---\n\nDepois\n"],
    ["table", "| A   | B   |\n| --- | --- |\n| 1   | 2   |\n"],
    ["quote", "> citação\n"],
    ["code", "```\ncódigo\n```\n"],
    ["heading", "## Título\n\ntexto\n"],
  ])("%s", (_name, markdown) => {
    expect(survivesTheEditor(markdown)).toBe(true);
    expect(throughTheEditor(markdown).trim()).toBe(markdown.trim());
  });
});
