import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import type { Database } from "@portfolio/db";
import * as schema from "@portfolio/db/schema/auth";
import { betterAuth } from "better-auth";

import type { AuthConfig } from "../config/types";
import { authorOnlyUserHook, signUpDisabled } from "../policies/signup";

export function createAuth(
  env: AuthConfig,
  database: Database,
  desktopOrigins: ReadonlyArray<string> = [],
) {
  return betterAuth({
    database: drizzleAdapter(database, { provider: "sqlite", schema }),
    trustedOrigins: [env.CORS_ORIGIN, ...desktopOrigins],
    emailAndPassword: { enabled: true, disableSignUp: signUpDisabled(env) },
    databaseHooks: { user: { create: { before: authorOnlyUserHook(env) } } },
    // BA9 / ADR 0024: in-memory counters do not hold across Workers isolates.
    rateLimit: { storage: "database", customRules: { "/get-session": false } },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    advanced: {
      // Workers: the client IP comes from Cloudflare, not from a spoofable header.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      defaultCookieAttributes: { sameSite: "none", secure: true, httpOnly: true },
    },
    plugins: [],
  });
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
