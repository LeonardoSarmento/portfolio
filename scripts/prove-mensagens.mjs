#!/usr/bin/env node
// Proof for the author inbox, against the REAL local stack (`alchemy dev`). Messages are written
// to the local D1 (the public send route is proved in prove-contato); the author account is created through the real
// sign-up during a bootstrap window; then everything is driven through the UI: list with unread
// marks, open (reads it), mark unread, delete in two steps. What the server stored is read back from
// the local D1 file. This run's messages and account are removed at the end.
// Screenshots go to proof/mensagens/; open each PNG before claiming "done".
//
//   node scripts/prove-mensagens.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();

const PREFIX = "Prova inbox";
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);

const rows = () => withD1((db) => db.prepare("select * from message where subject like ? order by created_at").all(`${PREFIX}%`));
// Written straight to the local D1 (own client hash): the public route's rate limit is proved in
// prove-contato, and earlier runs leave messages for this machine's hash that would block us here.
let seq = 0;
const send = (n, body) => {
  withD1((db) =>
    db.prepare("insert into message (id, name, email, subject, body, client_hash, created_at) values (?, ?, ?, ?, ?, ?, ?)")
      .run(crypto.randomUUID(), `Pessoa ${n}`, `pessoa${n}@example.com`, `${PREFIX} ${n}`, body, "prova-inbox", Date.now() + (seq += 1000)),
  );
  return 200;
};
// Other proofs leave messages behind; every count here is relative to what was there before us.
const unreadTotal = () => withD1((db) => db.prepare("select count(*) n from message where read_at is null").get().n);
const unreadText = (n) => `${n} ${n === 1 ? "não lida" : "não lidas"}`;
const anonymousList = () => fetch(`${stack.serverUrl}/trpc/message.list?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: { limit: 50 } }))}`);

let author;
let b;
try {
  const baseline = unreadTotal();
  if (rows().length > 0) {
    throw new Error(`Já existem mensagens "${PREFIX}" no D1 local; esta prova não mexe nelas.`);
  }
  author = await bootstrapAuthor(stack);

  console.log("Três mensagens no banco");
  check("a primeira é gravada", (send(1, "Primeira mensagem de teste, com texto suficiente.")) === 200);
  check("a segunda é aceita", (send(2, "Segunda mensagem.\nCom duas linhas e <b>tag</b> que não deve virar HTML.")) === 200);
  check("a terceira é aceita", (send(3, "Terceira mensagem, a mais nova de todas.")) === 200);
  check("D1: três mensagens, todas não lidas", rows().length === 3 && rows().every((r) => r.read_at === null));
  check("a caixa de entrada recusa quem não tem sessão (401)", (await anonymousList()).status === 401);

  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/mensagens", name: "mensagens" });
  const { text, go, shot, evaluate, viewport, fill, clickText, waitText, waitFor, noHScroll } = b;
  await viewport(1280, 800, false);

  await go("/mensagens", hasText("Welcome Back"));
  check("sem sessão, /mensagens manda para o login", (await evaluate(`location.pathname`)) === "/login");
  await fill("email", author.email);
  await fill("password", author.password);
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  await waitText("Welcome Autor");

  console.log("Lista");
  await clickText("Mensagens");
  check("mostra as três, a mais nova primeiro", await waitFor(`(() => { const l = [...document.querySelectorAll('a[data-unread]')].map((a) => a.innerText).filter((t) => t.includes('Prova inbox')); return l.length === 3 && l[0].includes('Prova inbox 3') && l[2].includes('Prova inbox 1'); })()`));
  check("o contador soma as três novas", (await text()).includes(unreadText(baseline + 3)));
  await shot("1-lista-nao-lidas");

  console.log("Abrir lê a mensagem");
  await clickText("Prova inbox 2");
  check("abre a mensagem com remetente e corpo", await waitFor(`location.pathname.startsWith('/mensagens/') && !!document.querySelector('[data-testid=message-body]')`));
  check("o e-mail é um link mailto", await evaluate(`!!document.querySelector('a[href="mailto:pessoa2@example.com"]')`));
  check("o texto é mostrado como texto, sem virar HTML", await evaluate(`document.querySelector('[data-testid=message-body]').innerText.includes('<b>tag</b>') && !document.querySelector('[data-testid=message-body] b')`));
  await shot("2-mensagem-aberta");
  await sleep(500);
  check("D1: a mensagem ficou lida", rows().find((r) => r.subject.endsWith("2")).read_at !== null);
  check("D1: as outras seguem não lidas", rows().filter((r) => r.read_at === null).length === 2);

  console.log("Marcar como não lida");
  await clickText("Marcar como não lida");
  check("volta para a lista", await waitFor(`location.pathname === '/mensagens'`));
  check("o contador voltou a incluir as três", await waitText(unreadText(baseline + 3)));
  check("D1: lida de novo é não lida", rows().every((r) => r.read_at === null));

  console.log("Ler outra e excluir em duas etapas");
  await clickText("Prova inbox 1");
  await waitFor(`!!document.querySelector('[data-testid=message-body]')`);
  await sleep(500); // abrir marca como lida: o contador da próxima checagem parte daí
  await clickText("Excluir");
  check("pede confirmação antes de apagar", await waitText("Confirmar exclusão"));
  check("nada foi apagado ainda", rows().length === 3);
  await shot("3-confirmar-exclusao");
  await clickText("Confirmar exclusão");
  check("volta para a lista", await waitFor(`location.pathname === '/mensagens'`));
  check("a lista não mostra a mensagem excluída", !(await text()).includes("Prova inbox 1"));
  check("D1: a mensagem foi removida, as outras ficaram", rows().length === 2 && !rows().some((r) => r.subject.endsWith("1")));
  check("o contador reflete as duas que sobraram", await waitText(unreadText(baseline + 2)));
  await sleep(800); // um erro tardio apareceria como aviso na tela
  check("nenhum aviso de erro depois de excluir", !(await text()).includes("não encontrada"));
  await shot("4-lista-depois");

  console.log("Mensagem que não existe");
  await go("/mensagens/00000000-0000-4000-8000-000000000000", hasText("Mensagem não encontrada"));
  check("mostra 'não encontrada'", (await text()).includes("Mensagem não encontrada"));
  await shot("5-nao-encontrada");

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/mensagens", hasText("Prova inbox"));
  check("sem rolagem horizontal na lista", await noHScroll());
  check("o link 'Mensagens' do cabeçalho cabe na tela", await evaluate(`(() => { const a = [...document.querySelectorAll('nav[aria-label=Principal] a')].find((x) => x.textContent === 'Mensagens'); const r = a.getBoundingClientRect(); return r.width > 0 && r.right <= document.documentElement.clientWidth; })()`));
  await shot("6-lista-celular");

  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  withD1((db) => db.prepare("delete from message where subject like ?").run(`${PREFIX}%`));
  removeAuthor(author);
  await stack.stop();
}
