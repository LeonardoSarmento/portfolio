import { splitLocale } from "@/i18n/url";

/** The address prefixes of the author area and the sign-in, with no language prefix. One list: the cache header reads it, and a test keeps robots.txt (a static file) in step with it. */
export const PRIVATE_PREFIXES = ["/login", "/dashboard", "/escrever", "/mensagens", "/rascunhos", "/analytics", "/configuracoes"] as const;

/**
 * What robots.txt blocks: the author area, not the sign-in page. The sign-in page holds nothing private (it is the form
 * and nothing else, and the server still decides who may enter), and a page that robots.txt or a noindex hides is
 * reported as "not crawlable" by Lighthouse and by search consoles. It is still never cached (PRIVATE_PREFIXES).
 */
export const ROBOTS_BLOCKED = PRIVATE_PREFIXES.filter((prefix) => prefix !== "/login");

/** Whether an address (with or without a language prefix) is a private screen. */
export function isPrivatePath(pathname: string): boolean {
  const { pathname: bare } = splitLocale(pathname);
  return PRIVATE_PREFIXES.some((prefix) => bare === prefix || bare.startsWith(`${prefix}/`));
}
