import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";

import { DEFAULT_LOCALE } from "./config";
import type { Locale } from "./config";
import { longDay, messageTime, shortDay, versionTime, whenShort } from "@/lib/dates";
import { createTranslate } from "./translate";
import type { Translate } from "./translate";

/**
 * Where the router writes the language it read from the URL (see `localeRewrite`). One per router, and the server
 * makes one router per request, so two visitors never share a language. A page never changes language in place
 * (the switcher loads the other address), so reading it once per render is enough.
 */
export type LocaleStore = { locale: Locale };
export const createLocaleStore = (): LocaleStore => ({ locale: DEFAULT_LOCALE });

const StoreContext = createContext<LocaleStore | null>(null);

export function I18nProvider({ store, children }: { store: LocaleStore; children: ReactNode }) {
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export type I18n = { locale: Locale; t: Translate };

/** The current language and its `t`. Outside a provider (a test, a stray render) it answers in the default language. */
export function useI18n(): I18n {
  const locale = useContext(StoreContext)?.locale ?? DEFAULT_LOCALE;
  return useMemo(() => ({ locale, t: createTranslate(locale) }), [locale]);
}

/** The site's date formats in the current language: `shortDay("2026-12-05")` is "5 dez", "Dec 5" or "12月5日". */
export function useDates() {
  const { locale } = useI18n();
  return useMemo(
    () => ({
      locale,
      shortDay: (day: string) => shortDay(day, locale),
      longDay: (day: string) => longDay(day, locale),
      whenShort: (value: unknown) => whenShort(value, locale),
      versionTime: (date: Date) => versionTime(date, locale),
      messageTime: (date: Date) => messageTime(date, locale),
    }),
    [locale],
  );
}

/** Just `t`, for the many components that need nothing else. */
export const useT = (): Translate => useI18n().t;

/** The store itself, for code that runs outside React's render (a toast raised by the query cache). */
export const useLocaleStore = (): LocaleStore => useContext(StoreContext) ?? { locale: DEFAULT_LOCALE };
