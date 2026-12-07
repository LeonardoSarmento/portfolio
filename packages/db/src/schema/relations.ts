import { defineRelations } from "drizzle-orm";

import * as auth from "./auth";
import * as message from "./message";
import * as post from "./post";

const schema = { ...auth, ...message, ...post };

export const relations = {
  ...defineRelations(schema),
  ...auth.authRelations,
};
