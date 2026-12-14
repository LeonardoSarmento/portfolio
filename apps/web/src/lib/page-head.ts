import { createTranslate } from "@/i18n/translate";
import type { TextKey } from "@/i18n/translate";
import type { LocaleStore } from "@/i18n/react";
import { pageMeta } from "@/lib/seo";

/** What a route's `head` receives: only what this helper reads. */
type HeadArgs = { match: { pathname: string; context: { i18n: LocaleStore } } };

/**
 * The `head` of an ordinary public page: its title, and its description with the social card. One place says how a page
 * presents itself, so a route only names its two texts.
 */
export function pageHead(titleKey: TextKey, descriptionKey: TextKey) {
  return ({ match }: HeadArgs) => {
    const { locale } = match.context.i18n;
    const t = createTranslate(locale);
    const title = t(titleKey);
    return { meta: [{ title }, ...pageMeta({ title, description: t(descriptionKey), path: match.pathname, locale, siteName: t("brand.name") })] };
  };
}

/** The `head` of a page that only needs a title (the author's screens, the sign-in), plus any extra tags such as `noindex`. */
export function titleHead(titleKey: TextKey, ...extra: Array<Record<string, string>>) {
  return ({ match }: HeadArgs) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)(titleKey) }, ...extra] });
}
