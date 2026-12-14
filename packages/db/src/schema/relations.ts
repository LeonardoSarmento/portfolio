import { defineRelations } from "drizzle-orm";

import * as aboutMedia from "./about-media";
import * as attachment from "./attachment";
import * as auth from "./auth";
import * as message from "./message";
import * as post from "./post";
import * as postVersion from "./post-version";

const schema = { ...aboutMedia, ...attachment, ...auth, ...message, ...post, ...postVersion };

export const relations = {
  ...defineRelations(schema),
  ...auth.authRelations,
};
