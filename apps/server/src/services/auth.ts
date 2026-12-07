import { createAuth as createConfiguredAuth } from "@portfolio/auth";
import type { Database } from "@portfolio/db";

import { ENV } from "../env.server";
import { getDb } from "./db";

export function createAuth(database?: Database) {
  return createConfiguredAuth(ENV, database ?? getDb());
}
