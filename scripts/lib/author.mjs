// The author account for proofs: created through the REAL sign-up route during a bootstrap window,
// removed afterwards. An account that already exists is never touched.
import { readFileSync } from "node:fs";

import { withD1 } from "./d1.mjs";

/** The author's e-mail is configuration (apps/server/.env), never printed. */
export function authorEmail() {
  const envFile = readFileSync("apps/server/.env", "utf8");
  const email = /^AUTHOR_EMAIL=(.+)$/m.exec(envFile)?.[1]?.trim().replaceAll(/^["']|["']$/g, "");
  if (!email) {
    throw new Error("AUTHOR_EMAIL não está definido em apps/server/.env");
  }
  return email;
}

/** Signs the author up (stack started with allowSignup "true"). The password lives in this process only. */
export async function bootstrapAuthor(stack) {
  const email = authorEmail();
  const exists = withD1((db) => db.prepare("select id from user where lower(email) = lower(?)").get(email));
  if (exists) {
    throw new Error("Já existe uma conta com o e-mail do autor no D1 local; esta prova não mexe nela. Use um D1 local limpo.");
  }
  const password = `${crypto.randomUUID()}-Aa1`;
  const response = await fetch(`${stack.serverUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: stack.webUrl },
    body: JSON.stringify({ email, password, name: "Autor" }),
  });
  if (response.status !== 200) {
    throw new Error(`O cadastro do autor falhou (${response.status}).`);
  }
  const id = (await response.json()).user?.id;
  return { email, password, id };
}

/** Removes the account this run created, with its sessions. */
export function removeAuthor(author) {
  if (!author?.id) {
    return;
  }
  withD1((db) => {
    db.prepare("delete from session where user_id = ?").run(author.id);
    db.prepare("delete from account where user_id = ?").run(author.id);
    db.prepare("delete from user where id = ?").run(author.id);
  });
}

/** Signs in through the login screen, like the author would. */
export async function loginThroughTheScreen(browser, author) {
  await browser.go("/login", (await import("./browser.mjs")).hasText("Welcome Back"));
  await browser.fill("email", author.email);
  await browser.fill("password", author.password);
  await browser.evaluate(`document.querySelector('button[type=submit]').click()`);
  return browser.waitText("Welcome Autor");
}
