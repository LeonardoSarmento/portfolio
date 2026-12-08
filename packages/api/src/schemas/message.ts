import { z } from "zod";

import { hasUnsafeChars, noUnsafe } from "./text";

/** Shared by the contact form (web) and the procedure (server). */
export const contactInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Informe seu nome")
    .max(80, "No máximo 80 caracteres")
    .refine((v) => !hasUnsafeChars(v), noUnsafe),
  email: z.email("E-mail inválido").max(254, "E-mail longo demais"),
  subject: z
    .string()
    .trim()
    .min(1, "Informe o assunto")
    .max(120, "No máximo 120 caracteres")
    .refine((v) => !hasUnsafeChars(v), noUnsafe),
  body: z
    .string()
    .trim()
    .min(10, "Escreva pelo menos 10 caracteres")
    .max(4000, "No máximo 4000 caracteres")
    .refine((v) => !hasUnsafeChars(v, true), noUnsafe),
  /** Honeypot: hidden from people, filled by bots. Anything here is dropped silently. */
  website: z.string().optional(),
});

export type ContactInput = z.infer<typeof contactInput>;

/** The contact screen's form: the design's single "De" field rides along; the server ignores it. */
export const contactFormInput = contactInput.extend({ from: z.string().optional() });
export type ContactFormInput = z.input<typeof contactFormInput>;

/** Author inbox: keyset pages, newest first. The cursor is the `(created_at, id)` of the last row. */
export const MESSAGES_PAGE = { default: 20, max: 50 } as const;

export const messageListInput = z
  .object({
    limit: z.number().int().min(1).max(MESSAGES_PAGE.max).default(MESSAGES_PAGE.default),
    cursor: z.object({ at: z.number().int(), id: z.string().max(64) }).optional(),
  })
  .default({ limit: MESSAGES_PAGE.default });

export const messageId = z.object({ id: z.uuid() });
export const messageReadInput = z.object({ id: z.uuid(), read: z.boolean() });

export type MessageListInput = z.infer<typeof messageListInput>;
