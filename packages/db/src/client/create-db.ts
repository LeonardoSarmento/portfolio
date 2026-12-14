import { drizzle } from "drizzle-orm/d1";

import { relations } from "../schema/relations";
import type { DatabaseConfig } from "./config";

export function createDb(env: DatabaseConfig) {
  return drizzle(env.DB, { relations });
}

export type Database = ReturnType<typeof createDb>;
