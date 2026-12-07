import { describe, expect, it } from "vite-plus/test";

import { postInput, slugify } from "./post";

describe("slugify", () => {
  it("lowercases, strips accents and joins words with single hyphens", () => {
    expect(slugify("Por que escolhi TanStack para o novo portfólio")).toBe(
      "por-que-escolhi-tanstack-para-o-novo-portfolio",
    );
    expect(slugify("  Ação & Reação: 2048!  ")).toBe("acao-reacao-2048");
  });

  it("returns an empty string when there is nothing to keep", () => {
    expect(slugify("")).toBe("");
    expect(slugify("¡¿!?")).toBe("");
  });

  it("never exceeds 80 characters or ends with a hyphen", () => {
    const slug = slugify(`${"palavra ".repeat(30)}fim`);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });

  it("always produces something the post schema accepts", () => {
    for (const title of ["Olá, mundo", "A  B", "x".repeat(200), "Node.js 22 — novidades"]) {
      const slug = slugify(title);
      expect(postInput.safeParse({ slug, subject: "s", body: "", labels: [] }).success).toBe(true);
    }
  });
});
