import { toast } from "@portfolio/ui/components/toast";
import { examples, validateAvatar } from "open-bot-avatar";
import type { AvatarDefinition, AvatarState } from "open-bot-avatar";
import { useState } from "react";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { COMPANION } from "@/lib/avatar-definition";
import { DEFAULT_COMPANION_COLOR, useCompanion, useSiteSettings } from "@/lib/settings";
import { useSettingsChanges } from "@/lib/settings-admin";

const PRESETS: Array<AvatarDefinition> = [COMPANION, ...examples];
const STATES: Array<[AvatarState, string]> = [["idle", "Parado"], ["thinking", "Pensando"], ["working", "Trabalhando"], ["waiting", "Esperando"], ["done", "Pronto"], ["blocked", "Bloqueado"]];
const HEX = /^#[0-9a-fA-F]{6}$/;
const sameShape = (a: AvatarDefinition, b: AvatarDefinition) => a.body.path === b.body.path && JSON.stringify(a.eyes) === JSON.stringify(b.eyes);

/**
 * The companion: the character that walks the top bar and shows up in the loading, empty and sign-in screens.
 * Pick one of the drawings (the cat is the site's own), or paste your own definition (the open-bot-avatar JSON),
 * choose its colour and see it in every state before saving.
 */
export function CompanionPicker() {
  const saved = useCompanion();
  const settings = useSiteSettings();
  const { save } = useSettingsChanges();
  const [definition, setDefinition] = useState<AvatarDefinition>(saved.definition);
  const [color, setColor] = useState(saved.color);
  const [state, setState] = useState<AvatarState>("idle");
  const [json, setJson] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);

  const colorOk = HEX.test(color);
  const dirty = !sameShape(definition, saved.definition) || color.toLowerCase() !== saved.color.toLowerCase();
  const isDefault = !settings?.companion;

  function useJson() {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      setProblem("Isso não é um JSON válido.");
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

  function persist(next: { definition: AvatarDefinition; color: string } | null) {
    save.mutate({ companion: next } as Parameters<typeof save.mutate>[0], {
      onSuccess: () => toast.success(next ? "Companheiro salvo" : "Voltou o gato"),
      onError: (error) => setProblem(error.message),
    });
  }

  return (
    <section aria-label="Companheiro" className="border-line bg-card rounded-[14px] border p-5">
      <h2 className="font-display m-0 text-[15px] font-extrabold">Companheiro</h2>
      <p className="text-dim m-0 mt-1 text-[13px] leading-normal">O personagem da barra do topo e dos estados do site: carregando, vazio, erro e entrada.</p>

      <div role="radiogroup" aria-label="Desenho" className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
        {PRESETS.map((preset) => {
          const on = sameShape(preset, definition);
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => { setDefinition(preset); setProblem(null); }}
              className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs transition-colors ${on ? "border-signal text-signal-soft bg-signal/5" : "border-line-2 text-soft hover:text-foreground"}`}
            >
              <BotAvatar size={48} still definition={preset} color={color} />
              {preset.name}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <BotAvatar key={state} size={96} state={state} mood="happy" definition={definition} color={colorOk ? color : saved.color} />
          <div role="group" aria-label="Ver em cada estado" className="flex max-w-[330px] flex-wrap gap-1.5">
            {STATES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={state === id} onClick={() => setState(id)} className={`h-6 rounded-full border px-2.5 text-xs ${state === id ? "border-signal text-signal-soft" : "border-line-3 text-soft"}`}>{label}</button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-[13px]">
          Cor
          <input type="color" value={colorOk ? color : DEFAULT_COMPANION_COLOR} onChange={(e) => setColor(e.target.value)} aria-label="Escolher a cor" className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" />
          <input value={color} onChange={(e) => setColor(e.target.value)} aria-label="Cor em hexadecimal" aria-invalid={!colorOk} maxLength={7} className="border-line-2 bg-field focus:border-signal w-24 rounded-lg border px-2 py-1.5 text-sm tabular-nums outline-none" />
        </label>
      </div>

      <div className="mt-4">
        <button type="button" onClick={() => setShowJson(!showJson)} aria-expanded={showJson} className="text-dim hover:text-foreground text-[13px] underline underline-offset-2">
          {showJson ? "Esconder o desenho próprio" : "Usar um desenho próprio (JSON)"}
        </button>
        {showJson ? (
          <div className="mt-2 flex flex-col gap-2">
            <textarea value={json} onChange={(e) => setJson(e.target.value)} rows={6} spellCheck={false} aria-label="Definição do avatar em JSON" placeholder='{ "version": 1, "id": "gato", "name": "Gato", "body": { "path": "M50 23C…Z" }, "eyes": { "x": 50, "y": 43, "spacing": 17, "scale": 1.1 } }' className="border-line-2 bg-field focus:border-signal w-full resize-y rounded-lg border px-3 py-2 font-mono text-xs outline-none" />
            <div>
              <button type="button" onClick={useJson} disabled={json.trim() === ""} className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] disabled:opacity-50">Ver este desenho</button>
            </div>
          </div>
        ) : null}
      </div>

      {problem ? <p role="alert" className="text-destructive m-0 mt-3 text-[13px]">{problem}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" onClick={() => persist({ definition, color })} disabled={!dirty || !colorOk || save.isPending} className="bg-cta inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-50">
          {save.isPending ? "Salvando…" : "Salvar companheiro"}
        </button>
        {!isDefault ? (
          <button type="button" onClick={() => { setDefinition(COMPANION); setColor(DEFAULT_COMPANION_COLOR); persist(null); }} disabled={save.isPending} className="border-line-3 inline-flex h-10 items-center rounded-lg border px-4 text-sm">
            Voltar ao gato
          </button>
        ) : null}
      </div>
    </section>
  );
}
