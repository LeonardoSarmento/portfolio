import type { AuthConfig } from "../config/types";

/** Single source of "who is the author" (ADR 0020, ADR 0026). */
export function isAuthor(
  user: { email: string } | null | undefined,
  env: Pick<AuthConfig, "AUTHOR_EMAIL">,
) {
  return !!user && user.email.toLowerCase() === env.AUTHOR_EMAIL.toLowerCase();
}
