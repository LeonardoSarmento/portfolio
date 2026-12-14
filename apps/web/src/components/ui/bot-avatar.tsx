import type { AvatarDefinition, AvatarMood, AvatarState } from "open-bot-avatar";
import type { AvatarMaterial, MountedAvatar } from "open-bot-avatar/dom";
import { useEffect, useRef, useState } from "react";

import { SectionBoundary } from "@/components/structure/section-boundary";
import { whenSettled } from "@/lib/settled";
import { useCompanion } from "@/lib/settings";
import type { CompanionMaterial, CompanionOptions } from "@/lib/settings";

/** The fur and the glass are separate imports, loaded only when a screen asks for them. */
async function loadMaterial(name: CompanionMaterial): Promise<AvatarMaterial | "flat"> {
  if (name === "fluffy") {return (await import("open-bot-avatar/materials/fluffy")).fluffy;}
  if (name === "glass") {return (await import("open-bot-avatar/materials/glass")).glass;}
  return "flat";
}

/** The material to draw with. A fixed pose never gets one (it would paint a WebGL canvas per thumbnail), and the body starts flat. */
function useMaterial(name: CompanionMaterial, enabled: boolean): AvatarMaterial | "flat" {
  const [material, setMaterial] = useState<AvatarMaterial | "flat">("flat");
  useEffect(() => {
    let current = true;
    void (enabled ? loadMaterial(name) : Promise.resolve("flat" as const)).then((loaded) => current && setMaterial(loaded));
    return () => {
      current = false;
    };
  }, [name, enabled]);
  return material;
}

type BotAvatarProps = {
  /** Lado em px. O elemento tem tamanho fixo desde o SSR, então não há salto de layout. */
  size?: number;
  state?: AvatarState;
  mood?: AvatarMood;
  /** Pose fixa, sem animação: use em listas e miniaturas. */
  still?: boolean;
  /** Cor fixa (estados de erro, por exemplo); sem ela vale a cor escolhida nas configurações. */
  color?: string;
  /** Desenho fixo (a prévia das configurações); sem ele vale o companheiro escolhido nas configurações. */
  definition?: AvatarDefinition;
  /** Opções fixas (a prévia das configurações); sem elas valem as escolhidas nas configurações. */
  options?: CompanionOptions;
  /** Os olhos seguem o cursor? Sem isto vale a opção das configurações. */
  follow?: boolean;
  /**
   * Reage ao cursor: sorri quando ele está em cima e comemora por um instante quando é clicado. Só vale no estado de
   * repouso (`idle`) e para o avatar animado; nos outros estados a pose já diz o que o site está fazendo.
   */
  interactive?: boolean;
  /**
   * Nome acessível. Vazio (padrão) marca o avatar como decorativo, para uso ao lado do
   * nome da pessoa, que já diz a mesma coisa.
   */
  label?: string;
};

/**
 * Avatar do open-bot-avatar. O pacote desenha em canvas, então só monta no cliente;
 * no servidor sai um espaço vazio do mesmo tamanho. `reducedMotion: "system"` respeita
 * prefers-reduced-motion. Os olhos seguem o cursor, a cor dos olhos, o volume e o acabamento vêm das
 * configurações (só os avatares animados seguem o cursor e usam material).
 */
function BotAvatarBody({
  size = 40,
  state: stateProp = "idle",
  mood: moodProp = "neutral",
  still = false,
  color: colorProp,
  definition: definitionProp,
  options: optionsProp,
  follow: followProp,
  interactive = true,
  label = "",
}: BotAvatarProps) {
  const companion = useCompanion();
  const definition = definitionProp ?? companion.definition;
  const color = colorProp ?? companion.color;
  const options = optionsProp ?? companion.options;
  // A fixed pose does not follow the pointer and stays flat.
  const follow = (followProp ?? options.follow) && !still;
  const [over, setOver] = useState(false);
  const [cheer, setCheer] = useState(false);
  useEffect(() => {
    if (!cheer) {return;}
    const timer = setTimeout(() => setCheer(false), 2600);
    return () => clearTimeout(timer);
  }, [cheer]);
  const reacts = interactive && !still && stateProp === "idle";
  const state = reacts && cheer ? "done" : stateProp;
  const mood = reacts && (over || cheer) ? "happy" : moodProp;
  const eyeColor = options.eyeColor ?? "#151515";
  const material = useMaterial(options.material, !still);
  // The drawing only changes when its geometry does (not on every render of the settings query).
  const shape = JSON.stringify([definition.body.path, definition.eyes]);
  const host = useRef<HTMLDivElement>(null);
  const avatar = useRef<MountedAvatar | null>(null);

  // The latest props, for the moment the drawing library arrives (it is a separate file, loaded after the page is up).
  const latest = useRef({ color, state, mood, still, label, followPointer: follow, eyeColor, depth: options.depth, material });
  latest.current = { color, state, mood, still, label, followPointer: follow, eyeColor, depth: options.depth, material };

  useEffect(() => {
    if (!host.current) {return;}
    const element = host.current;
    let current = true;
    // Drawn once the page has settled: the drawing is a few hundred ms of work that the first paint does not need.
    void Promise.all([whenSettled(), import("open-bot-avatar/dom")]).then(([, { mountAvatar }]) => {
      if (!current) {return;}
      avatar.current = mountAvatar(element, { definition, ...latest.current, reducedMotion: "system" });
    });
    return () => {
      current = false;
      avatar.current?.destroy();
      avatar.current = null;
    };
    // Montado de novo só quando o desenho muda; o resto vai por update() abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  useEffect(() => {
    avatar.current?.update({ color, state, mood, still, label, followPointer: follow, eyeColor, depth: options.depth, material });
  }, [color, state, mood, still, label, follow, eyeColor, options.depth, material]);

  return (
    <div
      ref={host}
      style={{ width: size, height: size, flex: "none" }}
      {...(reacts ? { onPointerEnter: () => setOver(true), onPointerLeave: () => setOver(false), onClick: () => setCheer(true), "data-reacts": "" } : {})}
    />
  );
}

/** The companion. If its drawing cannot be mounted the page keeps working: an empty space of the same size is left. */
export function BotAvatar(props: BotAvatarProps) {
  const size = props.size ?? 40;
  return (
    <SectionBoundary label="o companheiro" fallback={<div aria-hidden="true" style={{ width: size, height: size, flex: "none" }} />}>
      <BotAvatarBody {...props} />
    </SectionBoundary>
  );
}
