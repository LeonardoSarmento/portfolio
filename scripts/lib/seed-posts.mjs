// Puts the Markdown posts of apps/web/src/content/posts into the LOCAL D1 that `alchemy dev` keeps
// (a SQLite file), as published posts. Idempotent: a slug that already exists is left alone.
// This is fixture data for development and proofs; production content goes through the author API.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { openD1, withD1 } from "./d1.mjs";

const POSTS_DIR = "apps/web/src/content/posts";

function parse(file) {
  const raw = readFileSync(join(POSTS_DIR, file), "utf8").replaceAll("\r\n", "\n");
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw);
  const meta = {};
  for (const line of (match?.[1] ?? "").split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) {
      meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  const labels = (meta.labels ?? "")
    .replaceAll(/^\[|\]$/g, "")
    .split(",")
    .map((l) => l.trim().toLowerCase())
    .filter(Boolean);
  return {
    slug: file.replace(/\.md$/, ""),
    subject: meta.subject,
    body: (match?.[2] ?? raw).trim(),
    labels,
    // Noon UTC of the front-matter day, so the date never shifts with the time zone.
    publishedAt: Date.parse(`${meta.date}T12:00:00Z`),
  };
}

/** Waits for the server's migrations (the `post` table), then inserts. Returns how many were new. */
export async function seedPosts({ waitMs = 60_000 } = {}) {
  const db = openD1();
  const deadline = Date.now() + waitMs;
  while (!db.prepare("select 1 from sqlite_master where name = 'post'").get()) {
    if (Date.now() > deadline) {
      throw new Error("A tabela post não apareceu: as migrações foram aplicadas?");
    }
    await sleep(500);
  }
  const insert = db.prepare(`
    insert or ignore into post (id, slug, subject, body, labels, status, published_at, created_at, updated_at)
    values (?, ?, ?, ?, ?, 'published', ?, ?, ?)`);
  let created = 0;
  for (const file of readdirSync(POSTS_DIR).filter((name) => name.endsWith(".md"))) {
    const post = parse(file);
    if (!post.subject || Number.isNaN(post.publishedAt)) {
      throw new Error(`Front matter incompleto em ${file}`);
    }
    const result = insert.run(
      crypto.randomUUID(),
      post.slug,
      post.subject,
      post.body,
      JSON.stringify(post.labels),
      post.publishedAt,
      post.publishedAt,
      post.publishedAt,
    );
    created += Number(result.changes);
  }
  db.close();
  return created;
}

/** A draft in the local D1, to prove that drafts never reach the public list or page. */
export function seedDraft(slug = "rascunho-secreto") {
  withD1((db) =>
    db
      .prepare(
        `insert or ignore into post (id, slug, subject, body, labels, status, published_at)
         values (?, ?, 'Segredo de rascunho', 'conteudo que ninguem pode ver', '[]', 'draft', null)`,
      )
      .run(crypto.randomUUID(), slug),
  );
  return slug;
}

/** Removes the draft fixture, so a proof leaves the dev database as it found it. */
export function removeDraft(slug = "rascunho-secreto") {
  withD1((db) => db.prepare("delete from post where slug = ? and status = 'draft'").run(slug));
}
