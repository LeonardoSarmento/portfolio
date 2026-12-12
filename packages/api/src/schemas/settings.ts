import { z } from "zod";

import { hasUnsafeChars, noUnsafe } from "./text";

/** Profile texts the author may override, in the order the form shows them. */
export const PROFILE_TEXT_KEYS = [
  "name",
  "headline",
  "tagline",
  "role",
  "intro",
  "focus",
  "work",
  "availableFor",
  "city",
] as const;

/** Links the author may override; `email` is an address, the others are https URLs. */
export const PROFILE_LINK_KEYS = ["github", "linkedin", "instagram", "email"] as const;

/** Longest value per profile text, in characters. */
export const PROFILE_TEXT_MAX: Record<(typeof PROFILE_TEXT_KEYS)[number], number> = {
  name: 80,
  headline: 120,
  tagline: 160,
  role: 160,
  intro: 1200,
  focus: 160,
  work: 1200,
  availableFor: 120,
  city: 80,
};

/** Longest link, in characters. */
export const PROFILE_LINK_MAX = 200;

/** Longest e-mail, in characters. */
export const PROFILE_EMAIL_MAX = 120;

/** Companion limits: the SVG path, the eyes and the name. */
export const COMPANION_LIMITS = {
  pathMax: 4000,
  nameMax: 60,
  idMax: 40,
  eye: { x: [0, 100], y: [0, 100], spacing: [0, 60], scale: [0.2, 3] },
} as const;

/** The longest text the author can give one field; empty text (or null) removes the override. */
const text = (max: number, multiline = false) =>
  z
    .string()
    .trim()
    .max(max, `No máximo ${max} caracteres`)
    .refine((v) => !hasUnsafeChars(v, multiline), noUnsafe);

/**
 * An override of a profile text: an empty string or null means "use the site's default", and the
 * service then deletes the key. Anything else must pass the field's own rule.
 */
const override = <T extends z.ZodType>(rule: T) => z.union([z.null(), rule]).optional();

/** An https URL, or empty to remove the override. The scheme is https only (no http, no javascript:). */
const httpsUrl = z
  .string()
  .trim()
  .max(PROFILE_LINK_MAX, `No máximo ${PROFILE_LINK_MAX} caracteres`)
  .pipe(
    z.union([
      z.literal(""),
      z
        .url({ protocol: /^https$/, error: "Use um endereço que comece com https://" })
        .max(PROFILE_LINK_MAX),
    ]),
  );

const email = z
  .string()
  .trim()
  .max(PROFILE_EMAIL_MAX, `No máximo ${PROFILE_EMAIL_MAX} caracteres`)
  .pipe(z.union([z.literal(""), z.email("E-mail inválido").max(PROFILE_EMAIL_MAX)]));

/** One profile patch: every key optional, unknown keys refused. Empty or null removes an override. */
export const profilePatch = z.strictObject({
  name: override(text(PROFILE_TEXT_MAX.name)),
  headline: override(text(PROFILE_TEXT_MAX.headline)),
  tagline: override(text(PROFILE_TEXT_MAX.tagline)),
  role: override(text(PROFILE_TEXT_MAX.role)),
  intro: override(text(PROFILE_TEXT_MAX.intro, true)),
  focus: override(text(PROFILE_TEXT_MAX.focus)),
  work: override(text(PROFILE_TEXT_MAX.work, true)),
  availableFor: override(text(PROFILE_TEXT_MAX.availableFor)),
  city: override(text(PROFILE_TEXT_MAX.city)),
  links: z
    .strictObject({
      github: override(httpsUrl),
      linkedin: override(httpsUrl),
      instagram: override(httpsUrl),
      email: override(email),
    })
    .optional(),
});

/** The SVG path data: only the path commands, digits, spaces, commas, dots and minus signs. */
const svgPath = z
  .string()
  .min(1, "Informe o desenho do personagem")
  .max(COMPANION_LIMITS.pathMax, `No máximo ${COMPANION_LIMITS.pathMax} caracteres`)
  .regex(
    /^[MmLlHhVvCcSsQqTtAaZz0-9 ,.-]+$/,
    "O desenho aceita só comandos de caminho SVG, números, espaços, vírgulas, pontos e sinais de menos",
  );

const eye = (range: readonly [number, number]) => z.number().min(range[0]).max(range[1]);

/** A companion the author drew: the SVG body, the eyes and the colour. */
export const companionDefinition = z.strictObject({
  version: z.literal(1),
  id: z
    .string()
    .min(1)
    .max(COMPANION_LIMITS.idMax)
    .regex(/^[a-z0-9-]+$/, "Use letras minúsculas, números e hífens"),
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome do personagem")
    .max(COMPANION_LIMITS.nameMax, `No máximo ${COMPANION_LIMITS.nameMax} caracteres`)
    .refine((v) => !hasUnsafeChars(v), noUnsafe),
  body: z.strictObject({ path: svgPath }),
  eyes: z.strictObject({
    x: eye(COMPANION_LIMITS.eye.x),
    y: eye(COMPANION_LIMITS.eye.y),
    spacing: eye(COMPANION_LIMITS.eye.spacing),
    scale: eye(COMPANION_LIMITS.eye.scale),
  }),
});

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor no formato #rrggbb");

/** How the companion is drawn and behaves; everything is optional, a key left out keeps the site's default. */
export const COMPANION_MATERIALS = ["flat", "fluffy", "glass"] as const;
export const companionOptions = z.strictObject({
  /** The eyes follow the pointer. */
  follow: z.boolean(),
  /** The eyes' colour; null is the renderer's own dark default. */
  eyeColor: hexColor.nullable(),
  /** The body's volume, 0 (flat) to 14. */
  depth: z.number().min(0).max(14),
  /** The body's finish. */
  material: z.enum(COMPANION_MATERIALS),
});

/** The companion, or null for the default one. */
export const companion = z
  .strictObject({
    definition: companionDefinition,
    color: hexColor.nullable(),
    options: companionOptions.optional(),
  })
  .nullable();

/** The ways the animated background can look: the classic ones and the festive ones. */
export const BACKGROUND_MODES = [
  "dots",
  "grid",
  "aurora",
  "none",
  // Follows the calendar: the festivity of the day, and the dots on the other days.
  "auto",
  "natal",
  "ano-novo",
  "carnaval",
  "junina",
  "halloween",
  "namorados",
] as const;

/** The background: how it looks and which of its effects run. `null` is the site's default (dots, all effects). */
export const background = z
  .strictObject({
    mode: z.enum(BACKGROUND_MODES),
    /** The occasional ripple, sweep and network. */
    pulses: z.boolean(),
    /** The reaction to the pointer. */
    pointer: z.boolean(),
  })
  .nullable();

/** What the author sends to save settings. A key left out keeps what is stored. */
export const settingsSave = z.strictObject({
  profile: profilePatch.optional(),
  companion: companion.optional(),
  background: background.optional(),
});

export type ProfilePatch = z.infer<typeof profilePatch>;
export type CompanionInput = z.infer<typeof companion>;
export type BackgroundInput = z.infer<typeof background>;
export type SettingsSaveInput = z.infer<typeof settingsSave>;
