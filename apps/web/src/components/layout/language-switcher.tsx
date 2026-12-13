import { useRouterState } from "@tanstack/react-router";

import { LOCALES, LOCALE_INFO } from "@/i18n/config";
import { useI18n } from "@/i18n/react";
import { joinLocale } from "@/i18n/url";

/**
 * Picks the language of the site. Each choice is a plain link to the same page under the other language's
 * address (`/posts` -> `/en/posts`): the server renders it in that language, and a shared link keeps it.
 */
export function LanguageSwitcher({ className = "", touch = false }: { className?: string; /** Phone drawer: 44 px targets instead of 32 px. */ touch?: boolean }) {
  const { locale, t } = useI18n();
  // The router's own location has no language prefix, so the same page can be addressed in any language.
  const { pathname, searchStr, hash } = useRouterState({ select: (s) => s.location });
  const tail = `${searchStr}${hash ? `#${hash}` : ""}`;
  return (
    <nav aria-label={t("language.change")} className={`flex items-center gap-1 ${className}`}>
      {LOCALES.map((target) => (
        <a
          key={target}
          href={`${joinLocale(pathname, target)}${tail}`}
          lang={target}
          hrefLang={target}
          title={LOCALE_INFO[target].name}
          aria-label={LOCALE_INFO[target].name}
          aria-current={target === locale ? "true" : undefined}
          className={`inline-flex ${touch ? "h-11 min-w-11" : "h-8 min-w-9"} items-center justify-center rounded-lg px-2 text-xs font-semibold active:scale-[0.97] ${
            target === locale ? "bg-line text-foreground" : "text-dim hover:[@media(hover:hover)]:bg-selected"
          }`}
        >
          {LOCALE_INFO[target].short}
        </a>
      ))}
    </nav>
  );
}
