import { brand } from "./brand";
import { nav } from "./nav";
import { account } from "./account";
import { notFound } from "./notFound";
import { errors } from "./errors";
import { theme } from "./theme";
import { companion } from "./companion";
import { language } from "./language";
import { inbox } from "./inbox";
import { keepReading } from "./keepReading";
import { viewAs } from "./viewAs";
import { common } from "./common";
import { reader } from "./reader";
import { period } from "./period";
import { landing } from "./landing";
import { shortcuts } from "./shortcuts";
import { states } from "./states";
import { search } from "./search";
import { login } from "./login";
import { contact } from "./contact";
import { onboarding } from "./onboarding";
import { projects } from "./projects";
import { about } from "./about";
import { pages } from "./pages";
import { archive } from "./archive";
import { resumePage } from "./resumePage";
import { settings } from "./settings";
import { dashboard } from "./dashboard";
import { drafts } from "./drafts";
import { messages } from "./messages";
import { analytics } from "./analytics";
import { postTools } from "./postTools";
import { editor } from "./editor";

/**
 * The original text, and the contract: `Messages` (below) is this object's shape, so every other language must have
 * the very same keys or the compiler says which are missing. A message is a string, or a function when the text
 * depends on a value (a name, a count); a function lets each language put the value where its grammar wants it.
 *
 * One file per area (`nav.ts`, `posts.ts`, ...): to translate a new screen, add its area here and in each language.
 */
export const ptBR = {
  editor,
  postTools,
  analytics,
  messages,
  drafts,
  dashboard,
  settings,
  resumePage,
  archive,
  pages,
  about,
  projects,
  onboarding,
  contact,
  login,
  search,
  states,
  shortcuts,
  landing,
  period,
  reader,
  common,
  viewAs,
  keepReading,
  inbox,
  brand,
  nav,
  account,
  notFound,
  errors,
  theme,
  companion,
  language,
};

/** The shape every language must have: the same keys, each a string (or a function returning one). */
type Widen<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends (...args: infer A) => string ? (...args: A) => string : Widen<T[K]>;
};
export type Messages = Widen<typeof ptBR>;
