import { toast } from "@portfolio/ui/components/toast";
import { useState } from "react";

import { PROFILE_DEFAULTS, mergeProfile, useSiteSettings } from "@/lib/settings";
import type { Profile } from "@/lib/settings";
import { useSettingsChanges } from "@/lib/settings-admin";

type FieldKey = Exclude<keyof Profile, "links"> | `links.${keyof Profile["links"]}`;
type Field = { key: FieldKey; label: string; hint?: string; max: number; rows?: number; type?: "email" | "url" };

const GROUPS: Array<{ title: string; text: string; fields: Array<Field> }> = [
  {
    title: "Quem você é",
    text: "O que aparece no topo do Sobre, na lista de mensagens e no currículo.",
    fields: [
      { key: "name", label: "Nome", max: 80 },
      { key: "headline", label: "Saudação do Sobre", hint: "A frase do cabeçalho: “Oi, eu sou o Leonardo”.", max: 120 },
      { key: "tagline", label: "Uma linha sobre você", hint: "O que você faz e no que está focado agora.", max: 160 },
      { key: "role", label: "Cargo (no currículo)", max: 160 },
      { key: "intro", label: "Apresentação", hint: "Duas ou três frases: quem você é, o que constrói, o que busca.", max: 1200, rows: 6 },
    ],
  },
  {
    title: "O que você faz",
    text: "Os cartões “Foco” e “No que trabalho” do Sobre.",
    fields: [
      { key: "focus", label: "Foco", max: 160 },
      { key: "work", label: "No que trabalho", max: 1200, rows: 5 },
    ],
  },
  {
    title: "Disponibilidade e lugar",
    text: "O selo verde do Sobre e da janela de contato.",
    fields: [
      { key: "availableFor", label: "Disponível para", hint: "Aparece como “Disponível para …”.", max: 120 },
      { key: "city", label: "Cidade", max: 80 },
    ],
  },
  {
    title: "Links",
    text: "As redes do Sobre, do Contato e do currículo. Só endereços https.",
    fields: [
      { key: "links.github", label: "GitHub", max: 200, type: "url" },
      { key: "links.linkedin", label: "LinkedIn", max: 200, type: "url" },
      { key: "links.instagram", label: "Instagram", max: 200, type: "url" },
      { key: "links.email", label: "E-mail", max: 120, type: "email" },
    ],
  },
];

const read = (profile: Profile, key: FieldKey): string => (key.startsWith("links.") ? profile.links[key.slice(6) as keyof Profile["links"]] : (profile[key as Exclude<keyof Profile, "links">] as string | null)) ?? "";

/**
 * The facts about the author. Each field starts at what the site shows now; a value equal to the site's own
 * default is not stored (the field goes back to following lib/about.ts), anything else is the author's.
 */
export function ProfileForm() {
  const settings = useSiteSettings();
  const current = mergeProfile(settings?.profile as Parameters<typeof mergeProfile>[0]);
  const { save } = useSettingsChanges();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(GROUPS.flatMap((g) => g.fields).map((f) => [f.key, read(current, f.key)])));
  const [error, setError] = useState<string | null>(null);

  const dirty = GROUPS.flatMap((g) => g.fields).some((f) => values[f.key] !== read(current, f.key));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const body: Record<string, unknown> = { links: {} };
    for (const field of GROUPS.flatMap((g) => g.fields)) {
      const value = (values[field.key] ?? "").trim();
      const stored = value === read(PROFILE_DEFAULTS, field.key) ? "" : value;
      if (field.key.startsWith("links.")) {
        (body.links as Record<string, string>)[field.key.slice(6)] = stored;
      } else {
        body[field.key] = stored;
      }
    }
    save.mutate({ profile: body } as Parameters<typeof save.mutate>[0], {
      onSuccess: () => toast.success("Perfil salvo"),
      onError: (e) => setError(e.message),
    });
  }

  return (
    <form onSubmit={submit} aria-label="Perfil" className="flex flex-col gap-5">
      {GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="border-line bg-card rounded-[14px] border p-5">
          <h2 className="font-display m-0 text-[15px] font-extrabold">{group.title}</h2>
          <p className="text-dim m-0 mt-1 text-[13px] leading-normal">{group.text}</p>
          <div className="mt-4 flex flex-col gap-4">
            {group.fields.map((field) => {
              const value = values[field.key] ?? "";
              const base = read(PROFILE_DEFAULTS, field.key);
              const id = `profile-${field.key.replace(".", "-")}`;
              const box = "border-line-2 bg-field focus:border-signal w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors";
              return (
                <div key={field.key} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline gap-2">
                    <label htmlFor={id} className="text-[13px] font-medium">{field.label}</label>
                    <span className="flex-1" />
                    {value !== base ? (
                      <button type="button" onClick={() => setValues({ ...values, [field.key]: base })} className="text-dim hover:text-foreground text-xs underline underline-offset-2">
                        Restaurar o padrão
                      </button>
                    ) : null}
                    <span className={`text-xs tabular-nums ${value.length > field.max ? "text-destructive" : "text-faint"}`}>{value.length}/{field.max}</span>
                  </div>
                  {field.rows ? (
                    <textarea id={id} rows={field.rows} value={value} maxLength={field.max + 200} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })} className={`${box} resize-y leading-relaxed`} />
                  ) : (
                    <input id={id} type={field.type ?? "text"} value={value} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })} className={box} />
                  )}
                  {field.hint ? <span className="text-faint text-xs">{field.hint}</span> : null}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <div className="bg-background/85 border-line sticky bottom-0 z-10 flex items-center gap-3 border-t py-3 backdrop-blur-sm">
        <button type="submit" disabled={!dirty || save.isPending} className="bg-cta inline-flex h-10 items-center rounded-lg px-5 text-sm font-semibold text-white disabled:opacity-50">
          {save.isPending ? "Salvando…" : "Salvar perfil"}
        </button>
        <span className="text-dim text-xs" aria-live="polite">{error ? <span className="text-destructive">{error}</span> : dirty ? "Há mudanças não salvas." : "Tudo salvo."}</span>
      </div>
    </form>
  );
}
