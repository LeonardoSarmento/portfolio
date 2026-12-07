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
