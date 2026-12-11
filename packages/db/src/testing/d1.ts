import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { createDb } from "../client/create-db";

type Row = Record<string, unknown>;

/** The slice of the D1 API that `drizzle-orm/d1` uses, backed by in-memory SQLite. */
function createD1Shim(sqlite: DatabaseSync) {
  function prepare(sql: string) {
    const statement = sqlite.prepare(sql);
    let params: Array<never> = [];
    const api = {
      bind(...values: Array<never>) {
        params = values;
        return api;
      },
      async all() {
        return { success: true, results: statement.all(...params) as Array<Row>, meta: {} };
      },
      async run() {
        const result = statement.run(...params);
        return {
          success: true,
          results: [],
          meta: { changes: result.changes, last_row_id: Number(result.lastInsertRowid) },
        };
      },
      async first() {
        return (statement.get(...params) as Row | undefined) ?? null;
      },
      async raw() {
        statement.setReturnArrays(true);
        try {
          return statement.all(...params) as unknown as Array<Array<unknown>>;
        } finally {
          statement.setReturnArrays(false);
        }
      },
    };
    return api;
  }
  return {
    prepare,
    exec: async (sql: string) => sqlite.exec(sql),
    /**
     * D1 `batch`: in order, all or nothing. The transaction is opened here, on the in-memory
     * SQLite, because the real binding rejects BEGIN/COMMIT (ADR 0033).
     */
    async batch(statements: Array<{ all(): Promise<unknown> }>) {
      sqlite.exec("BEGIN");
      try {
        const results: Array<unknown> = [];
        for (const statement of statements) {
          results.push(await statement.all());
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

/** Applies every generated migration, in folder-name order, like the Alchemy deploy does. */
function migrate(sqlite: DatabaseSync, migrationsDir: string) {
  const folders = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted();
  for (const folder of folders) {
    const sql = readFileSync(join(migrationsDir, folder, "migration.sql"), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      sqlite.exec(statement);
    }
  }
}

/** A fresh in-memory database with the real schema and migrations (ADR 0030). */
export function createTestDb() {
  const sqlite = new DatabaseSync(":memory:");
  migrate(sqlite, join(import.meta.dirname, "../migrations"));
  const shim = createD1Shim(sqlite);
  return createDb({ DB: shim as unknown as D1Database });
}
