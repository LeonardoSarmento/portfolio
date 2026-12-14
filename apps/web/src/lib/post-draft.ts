import type { Locale } from "@/i18n/config";
import { createTranslate } from "@/i18n/translate";
import type { Translate } from "@/i18n/translate";

/** Pure rules of a post draft: its types, the labels as typed, the signature that tells saved from unsaved, and the save-status wording. */

export type Existing = {
  id: string;
  slug: string;
  subject: string;
  body: string;
  labels: Array<string>;
  status: "draft" | "published";
};

export type Mode = "visual" | "markdown" | "preview";
export type Field = "slug" | "subject" | "body" | "labels";
export type FieldErrors = Partial<Record<Field, string>>;
export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: Date; auto: boolean }
  | { kind: "failed"; message: string };

/** The fields in the order the form reads them, for focusing the first one that is wrong. */
export const FIELDS: ReadonlyArray<Field> = ["subject", "slug", "labels", "body"];

/** Labels are typed as "a, b, c"; the server schema normalizes case and duplicates. */
export const splitLabels = (text: string) =>
  text
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean);

/** The labels so far plus new ones, without repeating one that differs only by case. */
export function addLabels(current: Array<string>, added: Array<string>) {
  const seen = new Set(current.map((label) => label.toLowerCase()));
  return [...current, ...added.filter((label) => !seen.has(label.toLowerCase()) && seen.add(label.toLowerCase()))];
}

/** What is on screen, as one string: equal to the saved signature means nothing is unsaved. */
export const draftSignature = (subject: string, slug: string, labels: Array<string>, body: string) =>
  JSON.stringify([subject, slug, labels.join(", "), body]);

const PT = createTranslate("pt-BR");
const clockFor = (locale: Locale) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });

/** The short state of the phone bar: "salvo agora", "não salvo"… */
export function phoneSavedText(saveState: SaveState, dirty: boolean, t: Translate = PT, locale: Locale = "pt-BR") {
  if (saveState.kind === "saving") {return t("editor.phoneSaving");}
  if (dirty) {return t("editor.phoneUnsaved");}
  if (saveState.kind === "saved") {
    return saveState.auto ? t("editor.phoneSavedAt", clockFor(locale).format(saveState.at)) : t("editor.phoneSaved");
  }
  return t("editor.phoneNoChanges");
}

/** The long save line of the desktop header and its title. */
export function saveStatusText(saveState: SaveState, dirty: boolean, published: boolean, t: Translate = PT, locale: Locale = "pt-BR") {
  if (saveState.kind === "saving") {return t("editor.saving");}
  if (saveState.kind === "failed") {return saveState.message;}
  if (dirty) {
    return published ? t("editor.unsavedLive") : t("editor.unsaved");
  }
  if (saveState.kind === "saved") {
    return saveState.auto ? t("editor.savedAuto", clockFor(locale).format(saveState.at)) : t("editor.saved");
  }
  return t("editor.noChanges");
}
