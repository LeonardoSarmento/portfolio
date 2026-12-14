import { useAppForm } from "@portfolio/form";
import { toast } from "@portfolio/ui/components/toast";
import { useState } from "react";

import { SettingsCard } from "@/components/settings/settings-card";
import { useT } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";
import { PROFILE_DEFAULTS, mergeProfile, useSiteSettings } from "@/lib/settings";
import type { Profile } from "@/lib/settings";
import { useSettingsChanges } from "@/lib/settings-admin";

type FieldKey = Exclude<keyof Profile, "links"> | `links.${keyof Profile["links"]}`;
type Field = { key: FieldKey; label: TextKey; hint?: TextKey; max: number; rows?: number; type?: "email" | "url" };

export const PROFILE_GROUPS: Array<{ id: string; icon: string; title: TextKey; text: TextKey; fields: Array<Field> }> = [
  {
    id: "quem-voce-e",
    icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
    title: "settings.profile.who",
    text: "settings.profile.whoText",
    fields: [
      { key: "name", label: "settings.profile.name", max: 80 },
      { key: "headline", label: "settings.profile.headline", hint: "settings.profile.headlineHint", max: 120 },
      { key: "tagline", label: "settings.profile.tagline", hint: "settings.profile.taglineHint", max: 160 },
      { key: "role", label: "settings.profile.role", max: 160 },
      { key: "intro", label: "settings.profile.intro", hint: "settings.profile.introHint", max: 1200, rows: 6 },
    ],
  },
  {
    id: "o-que-voce-faz",
    icon: "M3 7h18v13H3zM8 7V4h8v3M3 13h18",
    title: "settings.profile.does",
    text: "settings.profile.doesText",
    fields: [
      { key: "focus", label: "settings.profile.focus", max: 160 },
      { key: "work", label: "settings.profile.work", max: 1200, rows: 5 },
    ],
  },
  {
    id: "disponibilidade",
    icon: "M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
    title: "settings.profile.availability",
    text: "settings.profile.availabilityText",
    fields: [
      { key: "availableFor", label: "settings.profile.availableFor", hint: "settings.profile.availableForHint", max: 120 },
      { key: "city", label: "settings.profile.city", max: 80 },
    ],
  },
  {
    id: "links",
    icon: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
    title: "settings.profile.links",
    text: "settings.profile.linksText",
    fields: [
      { key: "links.github", label: "settings.profile.github", max: 200, type: "url" },
      { key: "links.linkedin", label: "settings.profile.linkedin", max: 200, type: "url" },
      { key: "links.instagram", label: "settings.profile.instagram", max: 200, type: "url" },
      { key: "links.email", label: "settings.profile.email", max: 120, type: "email" },
    ],
  },
];

const read = (profile: Profile, key: FieldKey): string => (key.startsWith("links.") ? profile.links[key.slice(6) as keyof Profile["links"]] : (profile[key as Exclude<keyof Profile, "links">] as string | null)) ?? "";

const ALL = PROFILE_GROUPS.flatMap((g) => g.fields);
/** Field names are flat (a dot would be a path for the form) and double as the control's id. */
const nameOf = (key: FieldKey) => `profile-${key.replace(".", "-")}`;

/**
 * The facts about the author. Each field starts at what the site shows now; a value equal to the site's own
 * default is not stored (the field goes back to following lib/about.ts), anything else is the author's.
 */
export function ProfileForm() {
  const t = useT();
  const settings = useSiteSettings();
  const current = mergeProfile(settings?.profile as Parameters<typeof mergeProfile>[0]);
  const { save } = useSettingsChanges();
  const [error, setError] = useState<string | null>(null);

  const initial: Record<string, string> = Object.fromEntries(ALL.map((f) => [nameOf(f.key), read(current, f.key)]));
  const form = useAppForm({
    defaultValues: initial,
    onSubmit: ({ value }) => {
      setError(null);
      const body: Record<string, unknown> = { links: {} };
      for (const field of ALL) {
        const text = (value[nameOf(field.key)] ?? "").trim();
        const stored = text === read(PROFILE_DEFAULTS, field.key) ? "" : text;
        if (field.key.startsWith("links.")) {
          (body.links as Record<string, string>)[field.key.slice(6)] = stored;
        } else {
          body[field.key] = stored;
        }
      }
      save.mutate({ profile: body } as Parameters<typeof save.mutate>[0], {
        onSuccess: () => toast.success(t("settings.profile.saved")),
        onError: (e) => setError(e.message),
      });
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      aria-label={t("settings.profile.formLabel")}
      className="flex flex-col gap-5"
    >
      <div className="@4xl:columns-2 @4xl:gap-5 flex flex-col gap-5 @4xl:block [&>section]:@4xl:mb-5">
      {PROFILE_GROUPS.map((group) => (
        <SettingsCard key={group.id} id={group.id} icon={group.icon} title={t(group.title)} text={t(group.text)}>
          <div className="flex flex-col gap-4">
            {group.fields.map((field) => {
              const name = nameOf(field.key);
              const base = read(PROFILE_DEFAULTS, field.key);
              return (
                <div key={field.key} className="relative">
                  <form.AppField name={name}>
                    {(f) =>
                      field.rows ? (
                        <f.TextareaField label={t(field.label)} description={field.hint && t(field.hint)} hideError rows={field.rows} className="[&_textarea]:resize-y [&_textarea]:text-sm" />
                      ) : (
                        field.type ? (
                        <f.LinkField label={t(field.label)} description={field.hint && t(field.hint)} hideError kind={field.type} />
                      ) : (
                        <f.TextField label={t(field.label)} description={field.hint && t(field.hint)} hideError />
                      )
                      )
                    }
                  </form.AppField>
                  {/* Sits on the label's line: restore the site's default, and the character count. */}
                  <form.Subscribe selector={(state) => state.values[name] ?? ""}>
                    {(value) => (
                      <div className="absolute top-0 right-0 flex items-baseline gap-2">
                        {value !== base ? (
                          <button type="button" onClick={() => form.setFieldValue(name, base)} className="text-dim hover:text-foreground text-xs underline underline-offset-2">
                            {t("settings.profile.restore")}
                          </button>
                        ) : null}
                        <span className={`text-xs tabular-nums ${value.length > field.max ? "text-destructive" : "text-faint"}`}>{value.length}/{field.max}</span>
                      </div>
                    )}
                  </form.Subscribe>
                </div>
              );
            })}
          </div>
        </SettingsCard>
      ))}
      </div>
      <form.Subscribe selector={(state) => ALL.some((f) => state.values[nameOf(f.key)] !== read(current, f.key))}>
        {(dirty) => (
          <div className="bg-background/85 border-line sticky bottom-0 z-10 flex items-center gap-3 border-t py-3 backdrop-blur-sm">
            <button type="submit" disabled={!dirty || save.isPending} className="bg-cta inline-flex h-10 items-center rounded-lg px-5 text-sm font-semibold text-white disabled:opacity-50">
              {save.isPending ? t("settings.saving") : t("settings.profile.save")}
            </button>
            <span className="text-dim text-xs" aria-live="polite">{error ? <span className="text-destructive">{error}</span> : dirty ? t("settings.unsaved") : t("settings.allSaved")}</span>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
