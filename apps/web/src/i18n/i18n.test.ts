import { describe, expect, it } from "vite-plus/test";

import { LOCALES } from "./config";
import { MESSAGES } from "./messages";
import { languageLinks } from "./seo";
import { createTranslate } from "./translate";
import { joinLocale, localeRewrite, splitLocale } from "./url";

describe("splitLocale / joinLocale", () => {
  it("reads the language from the first segment and strips it", () => {
    expect(splitLocale("/en/posts/x")).toEqual({ locale: "en-US", pathname: "/posts/x" });
    expect(splitLocale("/zh")).toEqual({ locale: "zh-CN", pathname: "/" });
    expect(splitLocale("/posts")).toEqual({ locale: "pt-BR", pathname: "/posts" });
    expect(splitLocale("/")).toEqual({ locale: "pt-BR", pathname: "/" });
  });

  it("does not take a longer first segment for a prefix", () => {
    expect(splitLocale("/english")).toEqual({ locale: "pt-BR", pathname: "/english" });
    expect(splitLocale("/entrada/x")).toEqual({ locale: "pt-BR", pathname: "/entrada/x" });
  });

  it("puts the prefix back, and leaves the default language bare", () => {
    expect(joinLocale("/posts/x", "en-US")).toBe("/en/posts/x");
    expect(joinLocale("/", "zh-CN")).toBe("/zh");
    expect(joinLocale("/posts", "pt-BR")).toBe("/posts");
  });

  it("round-trips every language", () => {
    for (const locale of LOCALES) {
      expect(splitLocale(joinLocale("/projetos/a", locale))).toEqual({ locale, pathname: "/projetos/a" });
      expect(splitLocale(joinLocale("/", locale))).toEqual({ locale, pathname: "/" });
    }
  });
});

describe("localeRewrite", () => {
  it("strips the prefix on the way in (and tells which language), writes it on the way out", () => {
    let current = "pt-BR" as (typeof LOCALES)[number];
    const rewrite = localeRewrite((l) => { current = l; }, () => current);
    const inside = rewrite.input({ url: new URL("https://site.test/en/posts?vista=favoritos") });
    expect(inside.pathname).toBe("/posts");
    expect(inside.search).toBe("?vista=favoritos");
    expect(current).toBe("en-US");
    expect(rewrite.output({ url: new URL("https://site.test/projetos") }).pathname).toBe("/en/projetos");
    rewrite.input({ url: new URL("https://site.test/posts") });
    expect(rewrite.output({ url: new URL("https://site.test/projetos") }).pathname).toBe("/projetos");
  });
});

describe("languageLinks", () => {
  it("points the canonical at the current language and lists every language plus x-default", () => {
    const links = languageLinks("https://leosarmento.com", "/posts/x", "en-US");
    expect(links[0]).toEqual({ rel: "canonical", href: "https://leosarmento.com/en/posts/x" });
    expect(links.filter((l) => l.rel === "alternate").map((l) => [l.hrefLang, l.href])).toEqual([
      ["pt-BR", "https://leosarmento.com/posts/x"],
      ["en-US", "https://leosarmento.com/en/posts/x"],
      ["zh-CN", "https://leosarmento.com/zh/posts/x"],
      ["x-default", "https://leosarmento.com/posts/x"],
    ]);
  });

  it("writes the front page as the bare site or the language root", () => {
    expect(languageLinks("https://leosarmento.com", "/", "zh-CN")[0]!.href).toBe("https://leosarmento.com/zh");
    expect(languageLinks("https://leosarmento.com", "/", "pt-BR")[0]!.href).toBe("https://leosarmento.com/");
  });
});

describe("messages", () => {
  const flatten = (node: unknown, prefix = ""): Array<string> =>
    typeof node === "object" && node !== null
      ? Object.entries(node).flatMap(([key, value]) => flatten(value, `${prefix}${key}.`))
      : [prefix.slice(0, -1)];

  it("has the same keys in every language, and no empty text", () => {
    const original = flatten(MESSAGES["pt-BR"]).sort();
    for (const locale of LOCALES) {
      expect(flatten(MESSAGES[locale]).sort(), locale).toEqual(original);
    }
    for (const locale of LOCALES) {
      for (const key of original) {
        const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], MESSAGES[locale]);
        if (typeof value === "string") {
          expect(value.trim(), `${locale} ${key}`).not.toBe("");
        }
      }
    }
  });

  it("translates, with values where the text takes them", () => {
    expect(createTranslate("pt-BR")("nav.posts")).toBe("Posts");
    expect(createTranslate("en-US")("nav.minutesLeft", 5)).toBe("5 min left");
    expect(createTranslate("zh-CN")("nav.minutesLeft", 5)).toBe("还剩 5 分钟");
    expect(createTranslate("en-US")("account.menuOf", "Ana")).toBe("Account menu of Ana");
  });
});
