import { DEFAULT_LOCALE } from "./config";
import type { Locale } from "./config";
import { MESSAGES } from "./messages";
import type { Messages } from "./messages";

type Message = string | ((...args: never[]) => string);

/** Every dotted path that ends in a message: "nav.posts", "nav.minutesLeft". */
type Paths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends Message ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

type At<T, Path extends string> = Path extends `${infer Head}.${infer Rest}`
  ? Head extends keyof T ? At<T[Head], Rest> : never
  : Path extends keyof T ? T[Path] : never;

export type MessageKey = Paths<Messages>;
/** A text with no values takes none; a function message takes what the function asks for. */
type Args<K extends MessageKey> = At<Messages, K> extends (...args: infer A) => string ? A : [];

/** The keys whose text takes no values: the only ones that are safe to pick from a list at run time. */
export type TextKey = { [K in MessageKey]: Args<K> extends [] ? K : never }[MessageKey];

export type Translate = <K extends MessageKey>(key: K, ...args: Args<K>) => string;

function lookup(messages: Messages, key: string): Message | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    node = (node as Record<string, unknown> | undefined)?.[part];
  }
  return typeof node === "string" || typeof node === "function" ? (node as Message) : undefined;
}

/** A pure function of the language: no state, so the server, the browser and the tests all get the same answer. */
export function createTranslate(locale: Locale): Translate {
  return (key, ...args) => {
    // The compiler guarantees every key exists in every language; the fallback only guards a bad deploy of one language.
    const message = lookup(MESSAGES[locale], key) ?? lookup(MESSAGES[DEFAULT_LOCALE], key);
    if (message === undefined) {
      return key;
    }
    return typeof message === "function" ? (message as (...a: Array<unknown>) => string)(...args) : message;
  };
}
