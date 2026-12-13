/**
 * The site's languages: the one place that says which exist. Adding a language is: one entry here, one folder in
 * `messages/` (the compiler lists what is missing), nothing else.
 */
export const LOCALES = ["pt-BR", "en-US", "zh-CN"] as const;
export type Locale = (typeof LOCALES)[number];

/** The language of the original text; it has no prefix in the URL (`/posts`), the others do (`/en/posts`). */
export const DEFAULT_LOCALE: Locale = "pt-BR";

export type LocaleInfo = {
  /** The first segment of the URL; empty for the default language. */
  prefix: string;
  /** The language's own name, for the switcher. */
  name: string;
  /** Short code shown on small buttons. */
  short: string;
};

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  "pt-BR": { prefix: "", name: "Português", short: "PT" },
  "en-US": { prefix: "en", name: "English", short: "EN" },
  "zh-CN": { prefix: "zh", name: "中文", short: "中文" },
};

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);
