import { defineRelations } from "drizzle-orm";

import * as auth from "./auth";
import * as message from "./message";

const schema = { ...auth, ...message };

export const relations = {
  ...defineRelations(schema),
  ...auth.authRelations,
};
