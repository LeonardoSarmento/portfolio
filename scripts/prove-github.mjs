#!/usr/bin/env node
// Proof for the About page's GitHub block against the REAL local stack (`alchemy dev`), talking to the real GitHub API:
// before the first sync the page shows the copy kept in the code and says so; the author refreshes (anonymous and
// other accounts cannot); the server stores the snapshot in the local D1; the page then shows those numbers and
// says "Atualizado do GitHub"; a second refresh right away does nothing (GitHub's limit is low).
// Screenshots go to proof/github/; open each PNG before claiming "done".
//
//   node scripts/prove-github.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);

const snapshot = () => withD1((db) => db.prepare("select data, synced_at from github_snapshot where id = 'main'").get());
let author;
let b;
try {
  withD1((db) => db.prepare("delete from github_snapshot").run());
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/github", name: "github" });
  const { go, shot, evaluate, viewport, fill, waitText, waitFor, text } = b;
  await viewport(1280, 900, false);

  console.log("Antes da primeira atualização");
  await go("/", hasText("No GitHub"));
  const block = () => evaluate(`document.querySelector('#github').innerText`);
  check("a página mostra a cópia do código e diz a data dela", /Retrato do perfil público do GitHub em 11\/12\/2026/.test(await block()));
  check("a API pública devolve vazio (sem retrato ainda)", (await (await fetch(`${stack.serverUrl}/trpc/about.github`)).json()).result?.data === null);
  const refresh = (mode) => evaluate(`fetch(${JSON.stringify(`${stack.serverUrl}/trpc/about.refreshGithub`)}, { method: 'POST', credentials: ${mode}, headers: { 'content-type': 'application/json' } }).then(async (r) => ({ status: r.status, body: await r.json() }))`);
  check("sem sessão, pedir a atualização é recusado (401)", (await refresh("'omit'")).status === 401);
  check("e nada foi gravado", snapshot() === undefined);

  console.log("O autor atualiza");
  let signedIn = false;
  for (let attempt = 0; attempt < 3 && !signedIn; attempt += 1) {
    await go("/login", hasText("Esqueci a senha"));
    await sleep(500);
    await fill("email", author.email);
    await fill("password", author.password);
    await evaluate(`document.querySelector('button[type=submit]').click()`);
    signedIn = await waitText("Olá, Autor", 8000);
  }
  check("o autor entra", signedIn);
  const first = await refresh("'include'");
  check(`a atualização funciona com o GitHub de verdade (${first.status})`, first.status === 200 && first.body.result?.data?.updated === true);
  const row = snapshot();
  const data = row ? JSON.parse(row.data) : null;
  check("o D1 guarda o retrato, com repositórios, linguagens e o ano da conta", !!data && data.publicRepos > 0 && data.languages.length > 0 && data.since >= 2008 && Object.keys(data.repos).length > 0);
  console.log("  retrato:", JSON.stringify({ publicRepos: data?.publicRepos, since: data?.since, languages: data?.languages?.slice(0, 3), repos: Object.keys(data?.repos ?? {}).length }));
  const again = await refresh("'include'");
  check("pedir de novo logo em seguida não chama o GitHub outra vez", again.status === 200 && again.body.result?.data?.updated === false);
  check("e o retrato continua o mesmo", snapshot()?.synced_at === row?.synced_at);

  console.log("A página agora");
  await go("/", hasText("No GitHub"));
  check("a página já nasce com os números vivos e diz que foi atualizada do GitHub", /Atualizado do GitHub em \d{2}\/\d{2}\/\d{4}/.test(await block()));
  const live = await block();
  check("o número de repositórios é o do banco", live.includes(String(data.publicRepos)));
  check("as linguagens mais usadas são as do banco", data.languages.slice(0, 3).every(([name]) => live.includes(name)));
  await evaluate(`document.querySelector('#github').lastElementChild.scrollIntoView({ block: 'end' })`);
  await sleep(500);
  await shot("1-github-ao-vivo");
  check("os cartões seguem com os textos escritos pelo autor", (await block()).includes("Este site: o portfólio como caixa de e-mail"));
  check("sem exceções no console (fora o desencontro de hidratação conhecido)", b.consoleErrors.filter((e) => !String(e).startsWith("Uncaught Error: Hydration failed")).length === 0);
} finally {
  b?.close();
  withD1((db) => db.prepare("delete from github_snapshot").run());
  removeAuthor(author);
  await stack.stop();
}

