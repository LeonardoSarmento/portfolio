import { DEFAULT_LOCALE, LOCALES } from "./config";
import type { Locale } from "./config";
import { joinLocale } from "./url";

/**
 * The <link>s that tell search engines which address is this page in each language (and which is the page itself):
 * one `alternate` per language, `x-default` for visitors with no match, and the canonical of the current language.
 * `pathname` is the router's own (no language prefix); `site` is the origin, with no trailing slash.
 */
export function languageLinks(site: string, pathname: string, locale: Locale) {
  const href = (target: Locale) => `${site}${joinLocale(pathname, target)}`;
  return [
    { rel: "canonical", href: href(locale) },
    ...LOCALES.map((target) => ({ rel: "alternate", hrefLang: target, href: href(target) })),
    { rel: "alternate", hrefLang: "x-default", href: href(DEFAULT_LOCALE) },
  ];
}
