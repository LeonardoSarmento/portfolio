#!/usr/bin/env node
// Proof for scripts/import-posts.mjs, against the REAL local stack. The script signs in as the author
// through the real API and creates and publishes the posts; what it did is read back from the local
// D1. Only the seeded copies that are still identical to their files are removed first, so a post
// edited locally is never lost. The author account created for the run is removed at the end.
//
//   node scripts/prove-importar.mjs         (set EDGE_PATH to your Edge/Chrome binary if needed)
import { spawnSync } from "node:child_process";

import { bootstrapAuthor, removeAuthor } from "./lib/author.mjs";
import { check } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { readPostFiles } from "./lib/posts-files.mjs";
import { startStack } from "./lib/stack.mjs";

const files = readPostFiles();
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);

const rows = () => withD1((db) => db.prepare("select slug, subject, body, labels, status, published_at from post order by slug").all());
const bySlug = (slug) => rows().find((row) => row.slug === slug);

let author;
try {
  author = await bootstrapAuthor(stack);
  const env = (extra = {}) => ({
    ...process.env,
    IMPORT_SERVER_URL: stack.serverUrl,
    IMPORT_WEB_ORIGIN: stack.webUrl,
    IMPORT_EMAIL: author.email,
    IMPORT_PASSWORD: author.password,
    ...extra,
  });
  const run = (args, extra) =>
    spawnSync(process.execPath, ["scripts/import-posts.mjs", ...args], { env: env(extra), encoding: "utf8" });

  // Start from a site without the repository's posts, but keep anything edited locally.
  withD1((db) => {
    for (const post of files) {
      db.prepare("delete from post where slug = ? and subject = ? and body = ?").run(post.slug, post.subject, post.body);
    }
  });
  const left = rows().filter((row) => files.some((post) => post.slug === row.slug)).length;
  // A post a failed run left as a draft: the next import must finish it, not skip it.
  const orphan = files.find((post) => !bySlug(post.slug));
  withD1((db) => db.prepare("insert into post (id, slug, subject, body, labels, status) values (?, ?, ?, ?, ?, 'draft')").run(crypto.randomUUID(), orphan.slug, orphan.subject, orphan.body, JSON.stringify(orphan.labels)));
  const sessionsBefore = withD1((db) => db.prepare("select count(*) c from session where user_id = ?").get(author.id).c);
  console.log(`(partida: ${files.length - left} dos ${files.length} posts removidos; ${left} editado(s) localmente foram mantidos)`);
  const before = rows().length;

  console.log("Simulação (--dry-run)");
  const dry = run(["--dry-run"]);
  check("termina bem e lista os posts", dry.status === 0 && files.every((post) => dry.stdout.includes(post.slug)));
  check("não grava nada", rows().length === before);

  console.log("Credenciais ausentes ou erradas");
  const missing = spawnSync(process.execPath, ["scripts/import-posts.mjs"], { env: { ...process.env, IMPORT_SERVER_URL: "", IMPORT_EMAIL: "" }, encoding: "utf8" });
  check("sem variáveis, para com erro claro (código 2)", missing.status === 2 && missing.stderr.includes("Falta a variável"));
  const insecure = run([], { IMPORT_SERVER_URL: "http://example.com" });
  check("http fora de localhost é recusado (código 2), antes de enviar a senha", insecure.status === 2 && insecure.stderr.includes("sem criptografia"));
  const wrong = run([], { IMPORT_PASSWORD: "senha-errada-123" });
  check("senha errada: recusa (código 1) e não cria nada", wrong.status === 1 && rows().length === before);
  check("a mensagem de erro não repete a senha nem o e-mail", !(wrong.stdout + wrong.stderr).includes("senha-errada-123") && !(wrong.stdout + wrong.stderr).includes(author.email));

  console.log("Importação de verdade");
  const real = run([]);
  check("termina bem", real.status === 0);
  const created = files.length - left;
  check(`informa ${created} criado(s) e ${left} já existente(s)`, real.stdout.includes(`${created} criado(s), ${left} já existiam, 0 com falha`));
  check("o rascunho que uma execução anterior deixou foi publicado", real.stdout.includes(`publicado   ${orphan.slug} (estava como rascunho)`) && bySlug(orphan.slug)?.status === "published");
  check("e com a data original, sem tocar no texto", Number(bySlug(orphan.slug).published_at) === orphan.publishedAt && bySlug(orphan.slug).body === orphan.body);
  check("a importação encerrou a sessão que abriu", withD1((db) => db.prepare("select count(*) c from session where user_id = ?").get(author.id).c) === sessionsBefore);
  check("o D1 tem todos os posts do repositório", files.every((post) => bySlug(post.slug)));
  check("todos publicados", files.every((post) => bySlug(post.slug)?.status === "published"));
  const recreated = files.filter((post) => post.subject === bySlug(post.slug)?.subject);
  check("assunto e texto iguais aos arquivos", recreated.every((post) => bySlug(post.slug).body === post.body));
  check("labels iguais, em minúsculas", files.every((post) => JSON.stringify(JSON.parse(bySlug(post.slug).labels)) === JSON.stringify(post.labels)));
  check("cada post manteve a data original de publicação", files.every((post) => Number(bySlug(post.slug).published_at) === post.publishedAt));
  const publicList = await (await fetch(`${stack.serverUrl}/trpc/post.list?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: { limit: 50 } }))}`)).json();
  const listed = new Set(publicList[0].result.data.items.map((item) => item.slug));
  check("a lista pública já mostra os posts importados", files.every((post) => listed.has(post.slug)));
  check("e a página de um deles abre para o visitante", (await fetch(`${stack.webUrl}/posts/${files[0].slug}`)).status === 200);
  check("a saída não contém a senha nem o e-mail", !real.stdout.includes(author.password) && !real.stdout.includes(author.email));

  console.log("Rodar de novo não desfaz nada");
  withD1((db) => db.prepare("update post set subject = 'Editado depois da importação' where slug = ?").run(files[0].slug));
  const snapshot = JSON.stringify(rows());
  const again = run([]);
  check("termina bem, tudo 'já existe'", again.status === 0 && again.stdout.includes(`0 criado(s), ${files.length} já existiam, 0 com falha`));
  check("o que foi editado no banco continua editado (nunca sobrescreve)", bySlug(files[0].slug).subject === "Editado depois da importação");
  check("nenhuma linha mudou", JSON.stringify(rows()) === snapshot);
  withD1((db) => db.prepare("update post set subject = ? where slug = ?").run(files[0].subject, files[0].slug));
} finally {
  removeAuthor(author);
  await stack.stop();
}
