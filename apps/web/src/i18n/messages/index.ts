import type { Locale } from "../config";
import { enUS } from "./en-US";
import { ptBR } from "./pt-BR";
import type { Messages } from "./pt-BR";
import { zhCN } from "./zh-CN";

/** Every language's text. `Record<Locale, ...>` makes the compiler ask for the file of any language added to `LOCALES`. */
export const MESSAGES: Record<Locale, Messages> = {
  "pt-BR": ptBR,
  "en-US": enUS,
  "zh-CN": zhCN,
};

export type { Messages };
