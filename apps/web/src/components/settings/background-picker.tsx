import { useAppForm } from "@portfolio/form";
import { toast } from "@portfolio/ui/components/toast";
import { useStore } from "@tanstack/react-form";

import { AmbientView, resolveMode } from "@/components/layout/ambient";
import { SettingsCard } from "@/components/settings/settings-card";
import { FESTIVE_INFO, FESTIVES } from "@/lib/festivities";
import type { Festive } from "@/lib/festivities";
import type { TextKey, Translate } from "@/i18n/translate";
import { useT } from "@/i18n/react";
import { useEffect, useState } from "react";

import { DEFAULT_BACKGROUND, useBackground, useSiteSettings } from "@/lib/settings";
import type { Background, BackgroundMode } from "@/lib/settings";
import { useSettingsChanges } from "@/lib/settings-admin";

type Look = { id: BackgroundMode; label: TextKey; hint: TextKey; sample: string; emoji?: string };

/** The classic looks, each with a miniature drawn in CSS so the choice can be seen before it is saved. */
const CLASSIC: Array<Look> = [
  { id: "dots", label: "settings.bg.dots", hint: "settings.bg.dotsHint", sample: "[background-image:radial-gradient(circle,rgba(120,120,120,0.9)_1.2px,transparent_1.6px)] [background-size:12px_12px]" },
  { id: "grid", label: "settings.bg.grid", hint: "settings.bg.gridHint", sample: "[background-image:linear-gradient(rgba(110,110,110,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(110,110,110,0.45)_1px,transparent_1px)] [background-size:12px_12px]" },
  { id: "aurora", label: "settings.bg.aurora", hint: "settings.bg.auroraHint", sample: "[background-image:radial-gradient(60%_70%_at_80%_10%,rgba(74,222,128,0.5),transparent),radial-gradient(55%_60%_at_10%_95%,rgba(34,197,94,0.4),transparent)]" },
  { id: "none", label: "settings.bg.none", hint: "settings.bg.noneHint", sample: "" },
];

/** The name and the hint of each festive look, as dictionary keys. */
const FESTIVE_TEXT: Record<Festive, [TextKey, TextKey]> = {
  natal: ["settings.bg.natal", "settings.bg.natalHint"],
  "ano-novo": ["settings.bg.anoNovo", "settings.bg.anoNovoHint"],
  carnaval: ["settings.bg.carnaval", "settings.bg.carnavalHint"],
  junina: ["settings.bg.junina", "settings.bg.juninaHint"],
  halloween: ["settings.bg.halloween", "settings.bg.halloweenHint"],
  namorados: ["settings.bg.namorados", "settings.bg.namoradosHint"],
};

/** The festive looks: "Automático" follows the calendar, the others are fixed. */
const FESTIVE: Array<Look> = [
  { id: "auto", label: "settings.bg.auto", emoji: "🗓️", hint: "settings.bg.autoHint", sample: "[background-image:linear-gradient(120deg,rgba(239,68,68,0.35),rgba(250,204,21,0.3),rgba(34,197,94,0.3),rgba(168,85,247,0.35))]" },
  ...FESTIVES.map((id) => ({ id, label: FESTIVE_TEXT[id][0], hint: FESTIVE_TEXT[id][1], sample: FESTIVE_INFO[id].sample, emoji: FESTIVE_INFO[id].emoji })),
];

const nameOf = (t: Translate, mode: BackgroundMode) => {
  const look = [...CLASSIC, ...FESTIVE].find((l) => l.id === mode);
  return look ? t(look.label) : mode;
};

const same = (a: Background, b: Background) => a.mode === b.mode && a.pulses === b.pulses && a.pointer === b.pointer;

/**
 * The animated background behind every screen. The look and the effects are the author's choice and
 * apply to the whole site, visitors included; the default is the dotted grid with every effect.
 */
export function BackgroundPicker() {
  const t = useT();
  const saved = useBackground();
  const settings = useSiteSettings();
  const { save } = useSettingsChanges();
  const form = useAppForm({
    defaultValues: saved,
    onSubmit: ({ value }) => persist(value),
  });
  const values = useStore(form.store, (state) => state.values);
  const dirty = !same(values, saved);
  const isDefault = !settings?.background;

  function persist(next: Background | null) {
    save.mutate({ background: next } as Parameters<typeof save.mutate>[0], {
      onSuccess: () => toast.success(next ? t("settings.bg.saved") : t("settings.bg.resetDone")),
      onError: (error) => toast.error(error.message),
    });
  }

  const animated = values.mode === "dots" || values.mode === "grid";

  return (
    <SettingsCard className="@container" id="fundo" icon="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" title={t("settings.bg.title")} text={t("settings.bg.text")}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
        aria-label={t("settings.bg.formLabel")}
        className="flex flex-col gap-5"
      >
        <Preview values={values} />

        <form.AppField name="mode">
          {(f) => (
            <div className="flex flex-col gap-5">
              <LookGroup title={t("settings.bg.classics")} looks={CLASSIC} value={f.state.value} onPick={(id) => f.handleChange(id)} />
              <LookGroup title={t("settings.bg.festive")} looks={FESTIVE} value={f.state.value} onPick={(id) => f.handleChange(id)} />
            </div>
          )}
        </form.AppField>

        {animated ? (
          <div className="border-line flex flex-col gap-4 rounded-xl border px-4 py-4">
            <form.AppField name="pulses">
              {(f) => <f.SwitchField label={t("settings.bg.pulses")} description={t("settings.bg.pulsesHint")} />}
            </form.AppField>
            <form.AppField name="pointer">
              {(f) => <f.SwitchField label={t("settings.bg.pointer")} description={t("settings.bg.pointerHint")} />}
            </form.AppField>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2.5">
          <button type="submit" disabled={!dirty || save.isPending} className="bg-cta inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-50">
            {save.isPending ? t("settings.saving") : t("settings.bg.save")}
          </button>
          {!isDefault ? (
            <button type="button" onClick={() => { form.reset(DEFAULT_BACKGROUND); persist(null); }} disabled={save.isPending} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-sm">
              {t("settings.bg.reset")}
            </button>
          ) : null}
        </div>
      </form>
    </SettingsCard>
  );
}

/** The choice at work, in a small window: it follows the form, so it can be tried before it is saved. */
function Preview({ values }: { values: Background }) {
  const t = useT();
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const shown = resolveMode(values.mode, today);
  return (
    <div className="border-line bg-background relative isolate h-44 overflow-hidden rounded-xl border" role="img" aria-label={t("settings.bg.previewLabel", nameOf(t, shown))}>
      <AmbientView {...values} testId="ambient-preview" />
      <span className="bg-background/80 text-dim border-line absolute right-2.5 bottom-2.5 rounded-full border px-2.5 py-0.5 text-[11px] backdrop-blur-sm">
        {t("settings.bg.previewBadge", values.mode === "auto" ? t("settings.bg.previewAuto", shown === "dots" ? t("settings.bg.ordinaryDay") : nameOf(t, shown)) : nameOf(t, shown))}
      </span>
    </div>
  );
}

function LookGroup({ title, looks, value, onPick }: { title: string; looks: Array<Look>; value: BackgroundMode; onPick: (id: BackgroundMode) => void }) {
  const t = useT();
  return (
    <div role="radiogroup" aria-label={title} className="flex flex-col gap-2">
      <span className="text-faint text-[11px] font-semibold tracking-[0.08em] uppercase">{title}</span>
      <div className="grid grid-cols-2 gap-2.5 @xl:grid-cols-4">
        {looks.map((look) => {
          const on = value === look.id;
          return (
            <button
              key={look.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onPick(look.id)}
              className={`group flex flex-col gap-2 rounded-xl border p-2 text-left transition-colors ${on ? "border-signal bg-signal/5" : "border-line-2 hover:border-line-3"}`}
            >
              <span aria-hidden="true" className={`bg-background border-line flex h-16 w-full items-center justify-center rounded-lg border text-2xl ${look.sample}`}>{look.emoji ?? ""}</span>
              <span className={`px-1 text-[13px] font-semibold ${on ? "text-signal-soft" : ""}`}>{t(look.label)}</span>
              <span className="text-dim px-1 pb-1 text-xs leading-snug">{t(look.hint)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
