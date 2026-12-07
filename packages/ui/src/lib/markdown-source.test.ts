import { describe, expect, it } from "vite-plus/test";

import { mapProse, restoreEntities, stripHtmlComments } from "./markdown-source";

describe("stripHtmlComments", () => {
  it("drops a comment, on one line or many", () => {
    expect(stripHtmlComments("antes <!-- nota --> depois")).toBe("antes  depois");
    expect(stripHtmlComments("a\n\n<!-- ## linha 1\nlinha 2 -->\n\nb")).toBe("a\n\n\n\nb");
  });

  it("keeps a comment that is only a sample inside a code block", () => {
    const text = "```html\n<!-- exemplo -->\n<div></div>\n```";
    expect(stripHtmlComments(text)).toBe(text);
    const tilde = "~~~\n<!-- exemplo -->\n~~~";
    expect(stripHtmlComments(tilde)).toBe(tilde);
  });

  it("keeps a comment sample in a fence nested deep in a list", () => {
    const text = "- item\n  - fundo\n\n      ```html\n      <!-- exemplo -->\n      ```";
    expect(stripHtmlComments(text)).toBe(text);
  });

  it("keeps the opening and closing marks written inside inline code", () => {
    const text = "Use `<!--` para abrir e `-->` para fechar um comentário.";
    expect(stripHtmlComments(text)).toBe(text);
    expect(stripHtmlComments("Use `<!--` e <!-- nota --> depois")).toBe("Use `<!--` e  depois");
  });

  it("strips the prose around a code block and leaves the block alone", () => {
    expect(stripHtmlComments("<!-- x -->\n```\n<!-- y -->\n```\n<!-- z -->")).toBe("\n```\n<!-- y -->\n```\n");
  });

  it("is not fooled by a shorter fence closing a longer one", () => {
    const text = "````\n```\n<!-- ainda código -->\n```\n````";
    expect(stripHtmlComments(text)).toBe(text);
  });

  it("drops a comment that has code fences inside it (the real post of i18n has one)", () => {
    const text = "antes\n\n```ts\nreal();\n```\n\n<!-- ## Seção\n\n```tsx\nsó comentário();\n```\n\nmais texto -->\n\ndepois";
    expect(stripHtmlComments(text)).toBe("antes\n\n```ts\nreal();\n```\n\n\n\ndepois");
  });

  it("keeps working after a comment: the next code block is a code block again", () => {
    const text = "<!-- x\n```\n-->\n```\n<!-- exemplo -->\n```";
    expect(stripHtmlComments(text)).toBe("\n```\n<!-- exemplo -->\n```");
  });

  it("treats <!--> and <!---> as complete, empty comments", () => {
    expect(stripHtmlComments("a<!-->b\n\nc -->d")).toBe("ab\n\nc -->d");
    expect(stripHtmlComments("a<!--->b")).toBe("ab");
  });

  it("leaves other HTML and an unterminated comment as they are", () => {
    expect(stripHtmlComments("<div>x</div>")).toBe("<div>x</div>");
    expect(stripHtmlComments("<!-- sem fim")).toBe("<!-- sem fim");
    expect(stripHtmlComments("antes\n<!-- sem fim\ndepois")).toBe("antes\n<!-- sem fim\ndepois");
  });
});

describe("mapProse", () => {
  it("changes prose, never code blocks or inline code", () => {
    const text = "a b `a b` a b\n\n```\na b\n```\n\na b";
    expect(mapProse(text, (prose) => prose.replaceAll("a", "X"))).toBe("X b `a b` X b\n\n```\na b\n```\n\nX b");
  });
});

describe("restoreEntities (the editor writes & < > as entities; the site prints entities as they are)", () => {
  it("writes the characters back as they were typed", () => {
    expect(restoreEntities("Tom &amp; Jerry &lt;3 e a &gt; b")).toBe("Tom & Jerry <3 e a > b");
  });

  it("decodes once: a typed '&lt;' stays a literal '&lt;'", () => {
    expect(restoreEntities("Escreva &amp;lt; para o sinal")).toBe("Escreva &lt; para o sinal");
  });

  it("leaves code alone, where the text is literal", () => {
    const text = "`a &amp; b`\n\n```\n&lt; &amp;\n```";
    expect(restoreEntities(text)).toBe(text);
  });
});
