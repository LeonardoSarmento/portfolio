// Puts the Markdown posts of apps/web/src/content/posts into the LOCAL D1 that `alchemy dev` keeps
// (a SQLite file), as published posts. Idempotent: a slug that already exists is left alone.
// This is fixture data for development and proofs; production content goes through the author API.
import { setTimeout as sleep } from "node:timers/promises";

import { openD1, withD1 } from "./d1.mjs";
import { readPostFiles } from "./posts-files.mjs";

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
  for (const post of readPostFiles()) {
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
