import { DEFAULT_LOCALE, LOCALES, LOCALE_INFO } from "./config";
import type { Locale } from "./config";

const BY_PREFIX = new Map<string, Locale>(LOCALES.filter((l) => LOCALE_INFO[l].prefix).map((l) => [LOCALE_INFO[l].prefix, l]));

/** "/en/posts/x" -> { locale: "en-US", pathname: "/posts/x" }; no prefix means the default language. */
export function splitLocale(pathname: string): { locale: Locale; pathname: string } {
  const [, first = "", ...rest] = pathname.split("/");
  const locale = BY_PREFIX.get(first);
  if (!locale) {
    return { locale: DEFAULT_LOCALE, pathname };
  }
  return { locale, pathname: `/${rest.join("/")}` };
}

/** "/posts/x" + "en-US" -> "/en/posts/x"; the default language stays as it is. */
export function joinLocale(pathname: string, locale: Locale): string {
  const prefix = LOCALE_INFO[locale].prefix;
  if (!prefix) {
    return pathname;
  }
  return pathname === "/" ? `/${prefix}` : `/${prefix}${pathname}`;
}

/**
 * The router's URL rewriting (TanStack Router "rewrite"): routes are written once, without a prefix. Reading a URL
 * strips the prefix and remembers the language; writing a link puts the remembered prefix back.
 */
export function localeRewrite(onLocale: (locale: Locale) => void, current: () => Locale) {
  return {
    input: ({ url }: { url: URL }) => {
      const { locale, pathname } = splitLocale(url.pathname);
      onLocale(locale);
      url.pathname = pathname;
      return url;
    },
    output: ({ url }: { url: URL }) => {
      url.pathname = joinLocale(url.pathname, current());
      return url;
    },
  };
}
