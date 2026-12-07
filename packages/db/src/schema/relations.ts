import { defineRelations } from "drizzle-orm";

import * as schema from "./auth";

export const relations = {
  ...defineRelations(schema),
  ...schema.authRelations,
};
