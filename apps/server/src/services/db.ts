import { createDb } from "@portfolio/db";
import type { Database } from "@portfolio/db";

import { ENV } from "../env.server";

export function getDb(): Database {
  return createDb(ENV);
}
