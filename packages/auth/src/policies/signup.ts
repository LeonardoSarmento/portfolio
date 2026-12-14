import { APIError } from "better-auth/api";

import type { AuthConfig } from "../config/types";
import { isAuthor } from "./author";

/** BA7 / ADR 0020: sign-up stays closed unless ALLOW_SIGNUP=true (bootstrap window). */
export function signUpDisabled(env: Pick<AuthConfig, "ALLOW_SIGNUP">) {
  return env.ALLOW_SIGNUP !== "true";
}

/** Even during bootstrap, only the author's e-mail may create an account. */
export function authorOnlyUserHook(env: Pick<AuthConfig, "AUTHOR_EMAIL">) {
  return async (user: { email: string }) => {
    if (!isAuthor(user, env)) {
      throw new APIError("BAD_REQUEST", { message: "Sign-up unavailable" });
    }
  };
}
