#!/usr/bin/env node
// Proof for the login screen and the closed sign-up (docs: Padrões → Git e entrega → Como provar),
// against the REAL local stack (`alchemy dev`): the server Worker is asked to create an account and
// refuses. Nothing is mocked. Screenshots go to proof/login/; open each PNG before claiming "done".
//
//   node scripts/prove-login.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const asText = async (response) => `${response.status} ${await response.text()}`;

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/login", name: "login" });
  const { text, go, shot, evaluate, viewport, noHScroll } = b;
  const signUp = (email) =>
    fetch(`${stack.serverUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: stack.webUrl },
      body: JSON.stringify({ email, password: "correct-horse-battery", name: "Alguém" }),
    });

  console.log("Servidor real: o cadastro está fechado");
  const closed = await asText(await signUp("qualquer@example.com"));
  check("cadastro recusado pelo servidor (400)", closed.startsWith("400") && closed.includes("EMAIL_PASSWORD_SIGN_UP_DISABLED"));
  const closedForAuthor = await asText(await signUp("autor@example.com"));
  check("recusado também para outro e-mail, sem criar conta", closedForAuthor.startsWith("400"));
  const session = await (await fetch(`${stack.serverUrl}/api/auth/get-session`, { headers: { origin: stack.webUrl } })).text();
  check("sem sessão para quem não entrou", session === "null" || session === "");

  await viewport(1280, 800, false);
  console.log("Login abre em 'entrar', sem convite ao cadastro");
  await go("/login", hasText("Sign In"));
  const login = await text();
  check("mostra o formulário de entrada", login.includes("Sign In"));
  check("não oferece 'Sign Up' nem 'Need an account'", !login.includes("Sign Up") && !login.includes("Need an account"));
  check("não mostra o campo de nome do cadastro", !(await evaluate(`!!document.querySelector('input[name=name]')`)));
  check("a URL continua /login (sem ?cadastro=false)", (await evaluate(`location.pathname + location.search`)) === "/login");
  await shot("1-login-sem-cadastro");

  console.log("Cadastro só aparece na janela de bootstrap (?cadastro)");
  await go("/login?cadastro", hasText("Already have an account"));
  check("com ?cadastro a tela abre no formulário de cadastro", (await text()).includes("Already have an account"));
  check("o formulário de cadastro tem o campo de nome", await evaluate(`!!document.querySelector('input[name=name]')`));
  await shot("2-login-bootstrap");

  console.log("Navegar entre /login e /login?cadastro sem recarregar a página");
  await go("/login", hasText("Welcome Back"));
  await evaluate(`window.__marker = 1`);
  await evaluate(`(() => { history.pushState({}, '', '/login?cadastro'); window.dispatchEvent(new PopStateEvent('popstate')); })()`);
  await sleep(800);
  check("trocou para o cadastro na mesma página", (await text()).includes("Create Account") && (await evaluate(`window.__marker === 1`)));
  await evaluate(`(() => { history.pushState({}, '', '/login'); window.dispatchEvent(new PopStateEvent('popstate')); })()`);
  await sleep(800);
  check("voltou para a entrada na mesma página", (await text()).includes("Welcome Back") && (await evaluate(`window.__marker === 1`)));

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/login", hasText("Sign In"));
  check("login no celular sem 'Sign Up'", !(await text()).includes("Sign Up"));
  check("sem rolagem horizontal", await noHScroll());
  await shot("3-login-celular");

  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
