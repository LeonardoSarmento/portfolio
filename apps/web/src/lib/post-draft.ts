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

const clock = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** The short state of the phone bar: "salvo agora", "não salvo"… */
export function phoneSavedText(saveState: SaveState, dirty: boolean) {
  if (saveState.kind === "saving") {return "salvando…";}
  if (dirty) {return "não salvo";}
  if (saveState.kind === "saved") {
    return saveState.auto ? `salvo às ${clock.format(saveState.at)}` : "salvo agora";
  }
  return "sem alterações";
}

/** The long save line of the desktop header and its title. */
export function saveStatusText(saveState: SaveState, dirty: boolean, published: boolean) {
  if (saveState.kind === "saving") {return "Salvando…";}
  if (saveState.kind === "failed") {return saveState.message;}
  if (dirty) {
    return published ? "Alterações não salvas. Este post está no ar: salve para atualizá-lo." : "Alterações não salvas";
  }
  if (saveState.kind === "saved") {
    return saveState.auto ? `Salvo automaticamente às ${clock.format(saveState.at)}` : "Salvo";
  }
  return "Sem alterações";
}
