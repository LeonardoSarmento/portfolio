import { createAuth as createConfiguredAuth } from "@starter/auth";
import type { Database } from "@starter/db";

import { ENV } from "../env.server";
import { getDb } from "./db";

export function createAuth(database?: Database) {
  return createConfiguredAuth(ENV, database ?? getDb());
}
