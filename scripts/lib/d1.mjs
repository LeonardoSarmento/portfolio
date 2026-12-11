// The LOCAL D1 that `alchemy dev` keeps, as a SQLite file. Proofs read it to check what the real
// server stored, and reset the tables they own so a run does not depend on the previous one.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { ALCHEMY_DIR } from "./proof-env.mjs";

const D1_DIR = join(ALCHEMY_DIR, "local/d1/cloudflare-runtime-D1DatabaseObject");

export function openD1() {
  const file = readdirSync(D1_DIR).find(
    (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite",
  );
  if (!file) {
    throw new Error(`Nenhum banco D1 local em ${D1_DIR}`);
  }
  const db = new DatabaseSync(join(D1_DIR, file));
  db.exec("PRAGMA busy_timeout = 5000");
  return db;
}

/** Runs `fn(db)` and always closes the connection. */
export function withD1(fn) {
  const db = openD1();
  try {
    return fn(db);
  } finally {
    db.close();
  }
}
