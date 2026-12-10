import { getExample } from "open-bot-avatar";
import type { AvatarMood, AvatarState } from "open-bot-avatar";
import { mountAvatar } from "open-bot-avatar/dom";
import type { MountedAvatar } from "open-bot-avatar/dom";
import { useEffect, useRef } from "react";

type BotAvatarProps = {
  /** Lado em px. O elemento tem tamanho fixo desde o SSR, então não há salto de layout. */
  size?: number;
  /** Atividade do avatar (ex.: parado, falando). Ignorada quando `still` é verdadeiro. */
  state?: AvatarState;
  /** Expressão do avatar (ex.: neutro, feliz). */
  mood?: AvatarMood;
  /** Pose fixa, sem animação: use em listas e miniaturas. */
  still?: boolean;
  /** Cor de destaque em hexadecimal (`#rrggbb`). */
  color?: `#${string}`;
  /**
   * Nome acessível. Vazio (padrão) marca o avatar como decorativo, para uso ao lado do
   * nome da pessoa, que já diz a mesma coisa.
   */
  label?: string;
};

const definition = getExample("chat")!;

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
  color = "#4ade80",
  label = "",
}: BotAvatarProps) {
  const host = useRef<HTMLDivElement>(null);
  const avatar = useRef<MountedAvatar | null>(null);

  useEffect(() => {
    if (!host.current) {
      return;
    }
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
    // O avatar é montado uma vez; mudanças de props vão por update() abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    avatar.current?.update({ color, state, mood, still, label });
  }, [color, state, mood, still, label]);

  return <div ref={host} style={{ width: size, height: size, flex: "none" }} />;
}
