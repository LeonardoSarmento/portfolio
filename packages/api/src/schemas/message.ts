import { z } from "zod";

// Control characters, invisible direction marks and bidirectional overrides can spoof how text displays.
// Multi-line text (the body) may keep tab, LF and CR; one-line fields may not.
function hasUnsafeChars(value: string, allowWhitespaceControls = false) {
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    const whitespace = code === 0x09 || code === 0x0a || code === 0x0d;
    const control = code < 0x20 || (code >= 0x7f && code <= 0x9f);
    const marks = code === 0x06_1c || code === 0x20_0e || code === 0x20_0f;
    const bidi = (code >= 0x20_2a && code <= 0x20_2e) || (code >= 0x20_66 && code <= 0x20_69);
    if ((control && !(whitespace && allowWhitespaceControls)) || marks || bidi) {
      return true;
    }
  }
  return false;
}
const noUnsafe = { message: "Caracteres inválidos" } as const;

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
