#!/usr/bin/env node
// Imports the Markdown posts of apps/web/src/content/posts into a running site, as the author, through
// the same API the editor uses (create, then publish with the post's own date). It never touches a
// database directly, so it works against local dev, a preview, or production.
//
//   IMPORT_SERVER_URL=https://api.example.com \
//   IMPORT_WEB_ORIGIN=https://example.com \
//   IMPORT_EMAIL=autor@example.com IMPORT_PASSWORD=... \
//   node scripts/import-posts.mjs [--dry-run]
//
// Safe to run twice: a post whose address is already taken is left alone (it is never overwritten),
// so editing a post in the editor is never undone by an import. Credentials come from the
// environment only, never from arguments, and are never printed.
import { readPostFiles } from "./lib/posts-files.mjs";

const { IMPORT_SERVER_URL, IMPORT_WEB_ORIGIN, IMPORT_EMAIL, IMPORT_PASSWORD } = process.env;
const dryRun = process.argv.includes("--dry-run");

for (const [name, value] of Object.entries({ IMPORT_SERVER_URL, IMPORT_WEB_ORIGIN, IMPORT_EMAIL, IMPORT_PASSWORD })) {
  if (!value) {
    console.error(`Falta a variável ${name}.`);
    process.exit(2);
  }
}
const server = IMPORT_SERVER_URL.replace(/\/$/, "");
const headers = { "content-type": "application/json", origin: IMPORT_WEB_ORIGIN };

// The author's password travels in the sign-in request: never over plain http to a real host.
const host = new URL(server).hostname;
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(host);
if (new URL(server).protocol !== "https:" && !isLocal && process.env.IMPORT_ALLOW_HTTP !== "1") {
  console.error(`IMPORT_SERVER_URL usa http em ${host}: a senha viajaria sem criptografia. Use https.`);
  process.exit(2);
}

const posts = readPostFiles();
console.log(`${posts.length} post(s) encontrados em apps/web/src/content/posts`);
if (dryRun) {
  for (const post of posts) {
    console.log(`  [simulação] ${post.slug} (${new Date(post.publishedAt).toISOString().slice(0, 10)}) · ${post.labels.join(", ") || "sem labels"}`);
  }
  console.log("Nada foi enviado (--dry-run).");
  process.exit(0);
}

// Sign in as the author. The session cookie is forwarded by hand: it is `Secure`, so it would not
// be kept on a plain-http local server by a cookie jar.
const login = await fetch(`${server}/api/auth/sign-in/email`, {
  method: "POST",
  headers,
  body: JSON.stringify({ email: IMPORT_EMAIL, password: IMPORT_PASSWORD }),
});
if (!login.ok) {
  console.error(`Não foi possível entrar (${login.status}). Confira o e-mail e a senha do autor.`);
  process.exit(1);
}
const cookie = login.headers.getSetCookie().map((entry) => entry.split(";")[0]).join("; ");
if (!cookie) {
  console.error("O servidor não devolveu uma sessão.");
  process.exit(1);
}

async function call(path, input) {
  const response = await fetch(`${server}/trpc/${path}`, {
    method: "POST",
    headers: { ...headers, cookie },
    body: JSON.stringify(input),
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, code: body.error?.data?.code, data: body.result?.data };
}

// The author's own list, to tell a post that is already live from one a failed run left as a draft.
async function mine() {
  const all = new Map();
  let cursor;
  do {
    const input = encodeURIComponent(JSON.stringify({ limit: 50, ...(cursor && { cursor }) }));
    const response = await fetch(`${server}/trpc/post.adminList?input=${input}`, { headers: { ...headers, cookie } });
    const page = (await response.json().catch(() => ({}))).result?.data;
    if (!page) {
      break;
    }
    for (const item of page.items) {
      all.set(item.slug, item);
    }
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return all;
}

let created = 0;
let existing = 0;
let failed = 0;
let known;
for (const post of posts) {
  const made = await call("post.create", { slug: post.slug, subject: post.subject, body: post.body, labels: post.labels });
  if (made.code === "CONFLICT") {
    known ??= await mine();
    const found = known.get(post.slug);
    if (found?.status === "draft") {
      // A previous run created it but did not publish it: finish the job (the text is left as it is).
      const finished = await call("post.publish", { id: found.id, at: new Date(post.publishedAt).toISOString() });
      if (finished.status === 200) {
        created += 1;
        console.log(`  publicado   ${post.slug} (estava como rascunho)`);
      } else {
        failed += 1;
        console.error(`  FALHOU ao publicar ${post.slug} (${finished.status} ${finished.code ?? ""})`);
      }
      continue;
    }
    existing += 1;
    console.log(`  já existe   ${post.slug}`);
    continue;
  }
  if (!made.data?.id) {
    failed += 1;
    console.error(`  FALHOU      ${post.slug} (${made.status} ${made.code ?? ""})`);
    continue;
  }
  const published = await call("post.publish", { id: made.data.id, at: new Date(post.publishedAt).toISOString() });
  if (published.status !== 200) {
    failed += 1;
    console.error(`  FALHOU ao publicar ${post.slug} (${published.status} ${published.code ?? ""}); ficou como rascunho`);
    continue;
  }
  created += 1;
  console.log(`  criado      ${post.slug}`);
}
console.log(`\n${created} criado(s), ${existing} já existiam, ${failed} com falha.`);

// Leave no live session behind: it is the author's, and this script is done with it.
await fetch(`${server}/api/auth/sign-out`, { method: "POST", headers: { ...headers, cookie }, body: "{}" }).catch(() => undefined);
process.exit(failed ? 1 : 0);
