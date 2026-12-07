import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";

import {
  VISUAL_MAX_EMPHASIS_MARKS,
  VISUAL_MAX_LENGTH,
  readableForm,
  survivesTheEditor,
  throughTheEditor,
} from "./markdown-fidelity";

const CONTENT = join(import.meta.dirname, "../../../../apps/web/src/content");

/** The Markdown body of a real post or project, without its front matter. */
function body(kind: "posts" | "projects", file: string) {
  const raw = readFileSync(join(CONTENT, kind, `${file}.md`), "utf8").replaceAll("\r\n", "\n");
  return (/^---\n[\s\S]*?\n---\n?([\s\S]*)$/.exec(raw)?.[1] ?? raw).trim();
}

describe("readableForm", () => {
  it("ignores loose versus tight lists and the nesting order of bold and italic", () => {
    expect(readableForm("- a\n\n- b")).toBe(readableForm("- a\n- b"));
    expect(readableForm("***x***")).toBe(readableForm("**_x_**"));
  });

  it("keeps whitespace inside code, where it is content", () => {
    expect(readableForm("```\n  indented\n```")).not.toBe(readableForm("```\nindented\n```"));
  });

  it("tells different texts apart", () => {
    expect(readableForm("# a")).not.toBe(readableForm("## a"));
    expect(readableForm("a **b**")).not.toBe(readableForm("a b"));
  });
});

describe("survivesTheEditor (the real posts and projects, which decision 4 asked to measure)", () => {
  const opens: Array<["posts" | "projects", string]> = [
    ["posts", "2048"],
    ["posts", "campo-minado"],
    ["posts", "cobrinha"],
    ["posts", "hello-world"],
    ["posts", "jogo-da-velha"],
    ["posts", "por-que-tanstack"],
    ["posts", "sudoku"],
    ["posts", "wordle"],
    ["posts", "bem-vindo-ao-portfolio"],
    ["projects", "i18n-na-pratica"],
    ["projects", "roteamento"],
    ["projects", "tabela-com-url"],
    ["projects", "jogos"],
  ];
  // Why each one stays in the Markdown mode, so the list is a record and not a guess.
  const stays: Array<["posts" | "projects", string, string]> = [
    ["posts", "configurando-i18n", "an HTML comment and &nbsp; become visible text"],
    ["posts", "duas-chaves-ssh-github", "a fenced block of shell comments is split into a heading"],
    ["posts", "forca", "code inside a list gains a leading space"],
    ["projects", "data-table", "code inside a list gains a leading space"],
    ["projects", "dynamic-form", "code inside a list gains a leading space"],
    ["projects", "template-front-end", "code inside a list gains a leading space"],
  ];

  it.each(opens)("%s/%s opens in the visual editor and comes back with the same page", (kind, file) => {
    expect(survivesTheEditor(body(kind, file))).toBe(true);
  });

  it.each(stays)("%s/%s stays in Markdown: %s", (kind, file) => {
    expect(survivesTheEditor(body(kind, file))).toBe(false);
  });

  it("never rewrites what it refuses: the editor output is only a measurement", () => {
    const text = body("posts", "configurando-i18n");
    expect(throughTheEditor(text)).not.toBe(text);
    expect(survivesTheEditor(text)).toBe(false);
  });

  it("accepts a backslash hard break and refuses two trailing spaces, which the site does not break on", () => {
    expect(survivesTheEditor("linha um\\\nlinha dois")).toBe(true);
    expect(survivesTheEditor("linha um  \nlinha dois")).toBe(false);
  });

  it("writes a hard break the way the site renders it", () => {
    expect(throughTheEditor("linha um  \nlinha dois")).toBe("linha um\\\nlinha dois");
  });

  it("writes & < > back as they were typed, not as entities the site would print literally", () => {
    // Tiptap alone writes these as &amp; &lt; &gt;, which the site shows as "&amp;amp;" and so on.
    expect(throughTheEditor("Tom & Jerry <3 e a > b")).toBe("Tom & Jerry <3 e a > b");
    expect(survivesTheEditor("Tom & Jerry <3 e a > b")).toBe(true);
    expect(throughTheEditor("sobre `a & b` e a & b")).toBe("sobre `a & b` e a & b");
  });

  it("refuses task lists, which the editor does not have", () => {
    expect(survivesTheEditor("- [ ] tarefa\n- [x] feita")).toBe(false);
  });

  it("refuses footnotes, which the editor writes back wrongly", () => {
    expect(survivesTheEditor("Nota[^1]\n\n[^1]: texto da nota")).toBe(false);
  });

  it("refuses texts the editor could not process instantly", () => {
    expect(survivesTheEditor("palavra ".repeat(VISUAL_MAX_LENGTH / 8 + 10))).toBe(false);
    expect(survivesTheEditor("_a ".repeat(VISUAL_MAX_EMPHASIS_MARKS + 1))).toBe(false);
    expect(survivesTheEditor("palavra ".repeat(1000))).toBe(true);
  });

  it("refuses raw HTML and an empty-but-odd input safely", () => {
    expect(survivesTheEditor("<div>raw</div>\n\ntext")).toBe(false);
    expect(survivesTheEditor("")).toBe(true);
  });
});
