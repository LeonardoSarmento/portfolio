import type { AvatarDefinition, AvatarMood, AvatarState } from "open-bot-avatar";
import { mountAvatar } from "open-bot-avatar/dom";
import type { MountedAvatar } from "open-bot-avatar/dom";
import { useEffect, useRef } from "react";

import { useCompanion } from "@/lib/settings";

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
  /**
   * Nome acessível. Vazio (padrão) marca o avatar como decorativo, para uso ao lado do
   * nome da pessoa, que já diz a mesma coisa.
   */
  label?: string;
};

/**
 * Avatar do open-bot-avatar. O pacote desenha em canvas, então só monta no cliente;
 * no servidor sai um espaço vazio do mesmo tamanho. `reducedMotion: "system"` respeita
 * prefers-reduced-motion e `followPointer` fica desligado (o avatar é decorativo).
 */
export function BotAvatar({
  size = 40,
  state = "idle",
  mood = "neutral",
  still = false,
  color: colorProp,
  definition: definitionProp,
  label = "",
}: BotAvatarProps) {
  const companion = useCompanion();
  const definition = definitionProp ?? companion.definition;
  const color = colorProp ?? companion.color;
  // The drawing only changes when its geometry does (not on every render of the settings query).
  const shape = JSON.stringify([definition.body.path, definition.eyes]);
  const host = useRef<HTMLDivElement>(null);
  const avatar = useRef<MountedAvatar | null>(null);

  useEffect(() => {
    if (!host.current) {return;}
    avatar.current = mountAvatar(host.current, {
      definition,
      color,
      state,
      mood,
      still,
      label,
      followPointer: false,
      reducedMotion: "system",
    });
    return () => {
      avatar.current?.destroy();
      avatar.current = null;
    };
    // Montado de novo só quando o desenho muda; o resto vai por update() abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  useEffect(() => {
    avatar.current?.update({ color, state, mood, still, label });
  }, [color, state, mood, still, label]);

  return <div ref={host} style={{ width: size, height: size, flex: "none" }} />;
}
