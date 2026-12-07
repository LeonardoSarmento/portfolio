import { createDb } from "@starter/db";
import type { Database } from "@starter/db";

import { ENV } from "../env.server";

export function getDb(): Database {
  return createDb(ENV);
}
