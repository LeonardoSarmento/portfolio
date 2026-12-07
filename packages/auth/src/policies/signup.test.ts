import { createTestDb } from "@portfolio/db/testing/d1";
import { user } from "@portfolio/db/schema/auth";
import { describe, expect, it } from "vite-plus/test";

import type { AuthConfig } from "../config/types";
import { createAuth } from "../core/create-auth";
import { isAuthor } from "./author";
import { signUpDisabled } from "./signup";

/** Sign-up policy (ADR 0020): closed by default; only the author's e-mail, only in the bootstrap window. */
const ORIGIN = "http://localhost:3001";
const AUTHOR = "autor@example.com";

const baseEnv: AuthConfig = {
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "a-test-secret-with-at-least-32-characters!!",
  CORS_ORIGIN: ORIGIN,
  AUTHOR_EMAIL: AUTHOR,
};

/** "<status> <code> <message>" of an auth response, for asserting why it was refused. */
async function reason(response: Response) {
  const body = (await response.json()) as { code?: string; message?: string };
  return [response.status, body.code, body.message].filter(Boolean).join(" ");
}

function setup(env: Partial<AuthConfig> = {}) {
  const db = createTestDb();
  const auth = createAuth({ ...baseEnv, ...env }, db);
  const signUp = (email: string) =>
    auth.handler(
      new Request(`${baseEnv.BETTER_AUTH_URL}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify({ email, password: "correct-horse-battery", name: "Alguém" }),
      }),
    );
  const emails = async () => (await db.select({ email: user.email }).from(user)).map((r) => r.email);
  return { signUp, emails };
}

describe("signUpDisabled", () => {
  it("is closed unless ALLOW_SIGNUP is exactly 'true'", () => {
    expect(signUpDisabled({})).toBe(true);
    expect(signUpDisabled({ ALLOW_SIGNUP: "false" })).toBe(true);
    expect(signUpDisabled({ ALLOW_SIGNUP: "TRUE" })).toBe(true);
    expect(signUpDisabled({ ALLOW_SIGNUP: "1" })).toBe(true);
    expect(signUpDisabled({ ALLOW_SIGNUP: "true" })).toBe(false);
  });
});

describe("isAuthor", () => {
  const env = { AUTHOR_EMAIL: AUTHOR };

  it("matches the author e-mail ignoring case", () => {
    expect(isAuthor({ email: "AUTOR@Example.com" }, env)).toBe(true);
  });

  it("rejects other accounts and a missing user", () => {
    expect(isAuthor({ email: "visitante@example.com" }, env)).toBe(false);
    expect(isAuthor(null, env)).toBe(false);
    expect(isAuthor(undefined, env)).toBe(false);
  });
});

describe("POST /sign-up/email", () => {
  it("fails for everyone when ALLOW_SIGNUP is off, even for the author e-mail", async () => {
    const { signUp, emails } = setup();
    expect(await reason(await signUp(AUTHOR))).toContain("EMAIL_PASSWORD_SIGN_UP_DISABLED");
    expect(await reason(await signUp("visitante@example.com"))).toContain(
      "EMAIL_PASSWORD_SIGN_UP_DISABLED",
    );
    expect(await emails()).toEqual([]);
  });

  it.each(["TRUE", "1", "false", ""])("stays closed when ALLOW_SIGNUP is %j", async (value) => {
    const { signUp, emails } = setup({ ALLOW_SIGNUP: value });
    expect(await reason(await signUp(AUTHOR))).toContain("EMAIL_PASSWORD_SIGN_UP_DISABLED");
    expect(await emails()).toEqual([]);
  });

  it("rejects another e-mail during the bootstrap window", async () => {
    const { signUp, emails } = setup({ ALLOW_SIGNUP: "true" });
    // Rejected by the author-only hook, not by the "sign-up disabled" switch.
    expect(await reason(await signUp("visitante@example.com"))).toBe("400 Sign-up unavailable");
    expect(await emails()).toEqual([]);
  });

  it("creates the author account during the bootstrap window", async () => {
    const { signUp, emails } = setup({ ALLOW_SIGNUP: "true" });
    expect((await signUp(AUTHOR)).ok).toBe(true);
    expect(await emails()).toEqual([AUTHOR]);
  });
});
