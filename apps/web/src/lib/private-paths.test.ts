import { describe, expect, it } from "vite-plus/test";

import { PRIVATE_PREFIXES, ROBOTS_BLOCKED, isPrivatePath } from "./private-paths";

describe("isPrivatePath", () => {
  it("covers the author's screens, in every language", () => {
    for (const path of ["/login", "/dashboard", "/en/dashboard", "/zh/escrever/abc", "/mensagens/1", "/configuracoes"]) {
      expect(isPrivatePath(path), path).toBe(true);
    }
  });
  it("leaves the public pages alone, even when a name starts the same", () => {
    for (const path of ["/", "/posts", "/en/posts/hello", "/projetos/homefig", "/contato", "/dashboards-publicos"]) {
      expect(isPrivatePath(path), path).toBe(false);
    }
  });
});

describe("robots.txt", () => {
  it("disallows the author area in every language (one list, two readers)", async () => {
    const { readFileSync } = await import("node:fs");
    const robots = readFileSync(new URL("../../public/robots.txt", import.meta.url), "utf8");
    for (const prefix of ROBOTS_BLOCKED) {
      for (const language of ["", "/en", "/zh"]) {
        expect(robots, language + prefix).toContain(`Disallow: ${language}${prefix}`);
      }
    }
  });
  it("leaves the sign-in page crawlable, but never cached", async () => {
    const { readFileSync } = await import("node:fs");
    const robots = readFileSync(new URL("../../public/robots.txt", import.meta.url), "utf8");
    expect(robots).not.toContain("login");
    expect(PRIVATE_PREFIXES).toContain("/login");
    expect(ROBOTS_BLOCKED).not.toContain("/login");
  });
});
