import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@portfolio/ui/components/dropdown-menu";
import { useRouterState } from "@tanstack/react-router";

import { PathIcon } from "@/components/ui/path-icon";
import { LOCALES, LOCALE_INFO } from "@/i18n/config";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/react";
import { joinLocale } from "@/i18n/url";
import { THEMES, setTheme, useTheme } from "@/lib/theme";
import type { ThemeChoice } from "@/lib/theme";

const ICON_PATH = {
  sun: "M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
  moon: "M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z",
  monitor: "M3 5h18v11H3zM8 20h8M12 16v4",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18",
  check: "M5 12l5 5L20 7",
} as const;
const THEME_ICON: Record<ThemeChoice, string> = { light: ICON_PATH.sun, dark: ICON_PATH.moon, system: ICON_PATH.monitor };

/** The address of the page you are on, under another language's prefix (the router's own location has none). */
function useAddressIn() {
  const { pathname, searchStr, hash } = useRouterState({ select: (s) => s.location });
  return (target: Locale) => `${joinLocale(pathname, target)}${searchStr}${hash ? `#${hash}` : ""}`;
}

/** Changing language loads the same page under the other language's address: the server renders it in that language. */
const goTo = (href: string) => window.location.assign(href);

const trigger = "text-dim hover:[@media(hover:hover)]:bg-selected hover:[@media(hover:hover)]:text-foreground data-[popup-open]:bg-selected data-[popup-open]:text-foreground inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold";

/** Language menu for the desktop bar: the globe and the short code of the current language; each item in its own tongue. */
export function LanguageMenu() {
  const { locale, t } = useI18n();
  const addressIn = useAddressIn();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`${t("language.label")}: ${LOCALE_INFO[locale].name} ${LOCALE_INFO[locale].short}`} className={trigger}>
        <PathIcon d={ICON_PATH.globe} size={15} />
        {LOCALE_INFO[locale].short}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-44 text-[13px]">
        {LOCALES.map((target) => (
          <DropdownMenuItem key={target} lang={target} onSelect={() => (target === locale ? undefined : goTo(addressIn(target)))} className="min-h-9 justify-between gap-3">
            {LOCALE_INFO[target].name}
            {target === locale ? <PathIcon d={ICON_PATH.check} size={15} className="text-signal" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Theme menu for the desktop bar: the icon of the current choice; light, dark or the device's. */
export function ThemeMenu() {
  const { t } = useI18n();
  const current = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`${t("theme.label")}: ${t(`theme.${current}`)}`} className={trigger}>
        <PathIcon d={THEME_ICON[current]} size={15} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-44 text-[13px]">
        {THEMES.map((choice) => (
          <DropdownMenuItem key={choice} onSelect={() => setTheme(choice)} className="min-h-9 gap-2.5">
            <PathIcon d={THEME_ICON[choice]} size={15} />
            <span className="flex-1">{t(`theme.${choice}`)}</span>
            {choice === current ? <PathIcon d={ICON_PATH.check} size={15} className="text-signal" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const pill = (on: boolean) =>
  `inline-flex h-11 min-w-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold ${on ? "bg-line text-foreground" : "text-dim"}`;

/** The same two choices for the phone drawer, where the desktop bar does not exist: every option in sight, 44 px targets. */
export function PreferencesInline() {
  const { locale, t } = useI18n();
  const addressIn = useAddressIn();
  const current = useTheme();
  return (
    <div className="flex flex-col gap-1 px-3 py-2">
      <nav aria-label={t("language.change")} className="flex items-center gap-1">
        {LOCALES.map((target) => (
          <a key={target} href={addressIn(target)} lang={target} hrefLang={target} aria-label={LOCALE_INFO[target].name} aria-current={target === locale ? "true" : undefined} className={pill(target === locale)}>
            {LOCALE_INFO[target].short}
          </a>
        ))}
      </nav>
      <div role="group" aria-label={t("theme.label")} className="flex items-center gap-1">
        {THEMES.map((choice) => (
          <button key={choice} type="button" aria-pressed={choice === current} onClick={() => setTheme(choice)} className={pill(choice === current)}>
            <PathIcon d={THEME_ICON[choice]} size={15} />
            {t(`theme.${choice}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
