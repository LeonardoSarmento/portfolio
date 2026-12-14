import { useAppForm } from "@portfolio/form";
import { toast } from "@portfolio/ui/components/toast";
import { useStore } from "@tanstack/react-form";
import { examples, validateAvatar } from "open-bot-avatar";
import type { AvatarDefinition, AvatarState } from "open-bot-avatar";
import { useState } from "react";

import { SettingsCard } from "@/components/settings/settings-card";
import { useT } from "@/i18n/react";
import type { TextKey } from "@/i18n/translate";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { COMPANION } from "@/lib/avatar-definition";
import { DEFAULT_COMPANION_COLOR, DEFAULT_COMPANION_OPTIONS, useCompanion, useSiteSettings } from "@/lib/settings";
import type { CompanionOptions } from "@/lib/settings";
import { useSettingsChanges } from "@/lib/settings-admin";

const PRESETS: Array<AvatarDefinition> = [COMPANION, ...examples];
const STATES: Array<[AvatarState, TextKey]> = [["idle", "settings.companion.idle"], ["thinking", "settings.companion.thinking"], ["working", "settings.companion.working"], ["waiting", "settings.companion.waiting"], ["done", "settings.companion.done"], ["blocked", "settings.companion.blocked"]];
const HEX = /^#[0-9a-fA-F]{6}$/;
const sameShape = (a: AvatarDefinition, b: AvatarDefinition) => a.body.path === b.body.path && JSON.stringify(a.eyes) === JSON.stringify(b.eyes);

const MATERIALS: Array<[CompanionOptions["material"], TextKey, TextKey]> = [["flat", "settings.companion.flat", "settings.companion.flatHint"], ["fluffy", "settings.companion.fluffy", "settings.companion.fluffyHint"], ["glass", "settings.companion.glass", "settings.companion.glassHint"]];

/** A titled group of controls inside the card. */
function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <h3 className="text-faint m-0 text-[11px] font-semibold tracking-[0.08em] uppercase">{title}</h3>
        {hint ? <span className="text-faint text-xs">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

/**
 * The companion: the character that walks the top bar and shows up in the loading, empty and sign-in screens.
 * Pick one of the drawings (the cat is the site's own), or paste your own definition (the open-bot-avatar JSON),
 * choose its colour and see it in every state before saving.
 */
export function CompanionPicker() {
  const t = useT();
  const saved = useCompanion();
  const settings = useSiteSettings();
  const { save } = useSettingsChanges();
  const [definition, setDefinition] = useState<AvatarDefinition>(saved.definition);
  const [state, setState] = useState<AvatarState>("idle");
  // The colour and the pasted definition are fields of the shared form; the drawing is picked from the grid.
  const form = useAppForm({
    defaultValues: { color: saved.color, json: "", follow: saved.options.follow, eyeColor: saved.options.eyeColor ?? "", depth: saved.options.depth, material: saved.options.material as string },
  });
  const color = useStore(form.store, (s) => s.values.color);
  const json = useStore(form.store, (s) => s.values.json);
  const values = useStore(form.store, (s) => s.values);
  const eyeOk = values.eyeColor === "" || HEX.test(values.eyeColor);
  const options: CompanionOptions = {
    follow: values.follow,
    eyeColor: HEX.test(values.eyeColor) ? values.eyeColor : null,
    depth: values.depth,
    material: values.material as CompanionOptions["material"],
  };
  const sameOptions = (a: CompanionOptions, b: CompanionOptions) => a.follow === b.follow && a.depth === b.depth && a.material === b.material && (a.eyeColor ?? "").toLowerCase() === (b.eyeColor ?? "").toLowerCase();
  const [problem, setProblem] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);

  const colorOk = HEX.test(color);
  const dirty = !sameShape(definition, saved.definition) || color.toLowerCase() !== saved.color.toLowerCase() || !sameOptions(options, saved.options);
  const isDefault = !settings?.companion;

  function useJson() {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      setProblem(t("settings.companion.notJson"));
      return;
    }
    const result = validateAvatar(parsed);
    if (!result.ok) {
      setProblem(result.errors.join(" "));
      return;
    }
    setProblem(null);
    setDefinition(result.value);
  }

  function persist(next: { definition: AvatarDefinition; color: string; options: CompanionOptions } | null) {
    save.mutate({ companion: next } as Parameters<typeof save.mutate>[0], {
      onSuccess: () => toast.success(next ? t("settings.companion.saved") : t("settings.companion.backToCat")),
      onError: (error) => setProblem(error.message),
    });
  }

  return (
    <SettingsCard className="@container" id="companheiro" icon="M4 9l3-5 3 3h4l3-3 3 5v7a4 4 0 01-4 4H8a4 4 0 01-4-4zM9 13v1M15 13v1" title={t("settings.companion.title")} text={t("settings.companion.text")}>
      <div className="flex flex-col gap-6">
        {/* The stage: the character as the site will show it, in each state, before anything is saved. */}
        <div className="border-line relative isolate flex flex-wrap items-center gap-x-6 gap-y-4 overflow-hidden rounded-xl border p-5">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_120%_at_12%_50%,rgba(74,222,128,0.13),transparent_70%)]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(circle,rgba(120,120,120,0.35)_1px,transparent_1.4px)] [background-size:18px_18px]" />
          <span className="bg-background/60 border-line flex size-[132px] flex-none items-center justify-center rounded-full border shadow-[0_0_60px_rgba(74,222,128,0.12)]">
            <BotAvatar key={`${state}-${options.material}`} size={104} state={state} mood="happy" definition={definition} color={colorOk ? color : saved.color} options={options} />
          </span>
          <div className="flex min-w-[200px] flex-1 flex-col gap-2.5">
            <div>
              <div className="font-display text-lg leading-tight font-extrabold">{definition.name}</div>
              <p className="text-dim m-0 mt-0.5 text-xs">{options.follow ? t("settings.companion.followOn") : t("settings.companion.followOff")}</p>
            </div>
            <div role="group" aria-label={t("settings.companion.seeInState")} className="flex flex-wrap gap-1.5">
              {STATES.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={state === id} onClick={() => setState(id)} className={`h-7 rounded-full border px-3 text-xs transition-colors ${state === id ? "border-signal text-signal-soft bg-signal/10" : "border-line-3 text-soft hover:text-foreground"}`}>{t(label)}</button>
              ))}
            </div>
          </div>
        </div>

        <Block title={t("settings.companion.drawing")}>
          <div role="radiogroup" aria-label={t("settings.companion.drawing")} className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
            {PRESETS.map((preset) => {
              const on = sameShape(preset, definition);
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => { setDefinition(preset); setProblem(null); }}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs transition-colors ${on ? "border-signal text-signal-soft bg-signal/5" : "border-line-2 text-soft hover:text-foreground hover:border-line-3"}`}
                >
                  <BotAvatar size={40} still definition={preset} color={color} />
                  {preset.name}
                </button>
              );
            })}
          </div>
        </Block>

        <Block title={t("settings.companion.look")}>
          <div className="grid gap-x-6 gap-y-4 @xl:grid-cols-2">
            <form.AppField name="color">
              {(f) => <f.ColorField label={t("settings.companion.bodyColor")} fallback={DEFAULT_COMPANION_COLOR} />}
            </form.AppField>
            <form.AppField name="eyeColor">
              {(f) => <f.ColorField label={t("settings.companion.eyeColor")} description={t("settings.companion.eyeColorHint")} fallback="#151515" />}
            </form.AppField>
            <form.AppField name="material">
              {(f) => (
                <div role="radiogroup" aria-label={t("settings.companion.finish")} className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium">{t("settings.companion.finish")}</span>
                  <div className="border-line-2 bg-field grid grid-cols-3 gap-0.5 rounded-lg border p-0.5">
                    {MATERIALS.map(([id, label, hint]) => {
                      const on = f.state.value === id;
                      return (
                        <button key={id} type="button" role="radio" aria-checked={on} onClick={() => f.handleChange(id)} className={`flex flex-col items-center rounded-md px-2 py-1.5 transition-colors ${on ? "bg-line text-foreground shadow-sm" : "text-dim hover:text-foreground"}`}>
                          <span className="text-[13px] font-semibold">{t(label)}</span>
                          <span className="text-faint text-[11px]">{t(hint)}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-faint text-xs">{t("settings.companion.finishHint")}</span>
                </div>
              )}
            </form.AppField>
            <form.AppField name="depth">
              {(f) => <f.SliderField label={t("settings.companion.volume")} description={t("settings.companion.volumeHint")} min={0} max={14} />}
            </form.AppField>
          </div>
        </Block>

        <Block title={t("settings.companion.behaviour")}>
          <div className="border-line rounded-xl border px-4 py-3.5">
            <form.AppField name="follow">
              {(f) => <f.SwitchField label={t("settings.companion.follow")} description={t("settings.companion.followHint")} />}
            </form.AppField>
          </div>
        </Block>

        <div>
          <button type="button" onClick={() => setShowJson(!showJson)} aria-expanded={showJson} className="text-dim hover:text-foreground inline-flex items-center gap-1.5 text-[13px]">
            <span aria-hidden="true" className={`inline-block transition-transform ${showJson ? "rotate-90" : ""}`}>›</span>
            {showJson ? t("settings.companion.hideJson") : t("settings.companion.showJson")}
          </button>
          {showJson ? (
            <div className="mt-3 flex flex-col gap-2">
              <form.AppField name="json">
                {(f) => <f.CodeField label={t("settings.companion.jsonLabel")} hideLabel hideError language="json" title={t("settings.companion.jsonTitle")} rows={7} placeholder='{ "version": 1, "id": "gato", "name": "Gato", "body": { "path": "M50 23C…Z" }, "eyes": { "x": 50, "y": 43, "spacing": 17, "scale": 1.1 } }' />}
              </form.AppField>
              <div>
                <button type="button" onClick={useJson} disabled={json.trim() === ""} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] disabled:opacity-50">{t("settings.companion.useJson")}</button>
              </div>
            </div>
          ) : null}
        </div>

        {problem ? <p role="alert" className="text-destructive m-0 text-[13px]">{problem}</p> : null}
        <div className="border-line flex flex-wrap items-center gap-2.5 border-t pt-4">
          <button type="button" onClick={() => persist({ definition, color, options })} disabled={!dirty || !colorOk || !eyeOk || save.isPending} className="bg-cta inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-50">
            {save.isPending ? t("settings.saving") : t("settings.companion.save")}
          </button>
          {!isDefault ? (
            <button type="button" onClick={() => { setDefinition(COMPANION); form.reset({ color: DEFAULT_COMPANION_COLOR, json: "", follow: DEFAULT_COMPANION_OPTIONS.follow, eyeColor: "", depth: DEFAULT_COMPANION_OPTIONS.depth, material: DEFAULT_COMPANION_OPTIONS.material }); persist(null); }} disabled={save.isPending} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-sm">
              {t("settings.companion.reset")}
            </button>
          ) : null}
          {dirty ? <span className="text-dim text-xs" aria-live="polite">{t("settings.unsaved")}</span> : null}
        </div>
      </div>
    </SettingsCard>
  );
}
