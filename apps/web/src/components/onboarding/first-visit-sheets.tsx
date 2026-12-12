import { useEffect, useState } from "react";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PathIcon } from "@/components/ui/path-icon";
import { canShowInstallSteps, markSeen, useIsPhone, useSeen } from "@/lib/first-visit";

const primary = "bg-cta flex h-12 flex-1 items-center justify-center rounded-[10px] font-semibold text-white active:scale-[0.97]";
const ghost = "border-line-3 text-foreground flex h-12 items-center justify-center rounded-[10px] border active:scale-[0.97]";
const chip = "bg-[#1c1c1c] text-signal-soft flex size-11 flex-none items-center justify-center rounded-xl";

const TIPS = [
  { d: "M15 6l-6 6 6 6", title: "Deslize para a esquerda", hint: "arquiva ou favorita um post" },
  { d: "M12 5v14M6 13l6 6 6-6", title: "Puxe a lista para baixo", hint: "busca posts novos" },
  { d: "M4 6h16M4 12h10M4 18h13", title: "Toque no título ao ler", hint: "abre o sumário do post" },
] as const;

/**
 * Boards 48 and 49: the two first-visit sheets of the phone list. The gesture tips come first; the
 * "install" steps follow on iPhone/iPad Safari, once. Each shows once per device.
 */
export function FirstVisitSheets() {
  const phone = useIsPhone();
  const tipsSeen = useSeen("tips");
  const installSeen = useSeen("install");
  // Reading navigator needs the browser, so the install check waits for mount.
  const [canInstall, setCanInstall] = useState(false);
  useEffect(() => setCanInstall(canShowInstallSteps()), []);

  return (
    <>
      <BottomSheet open={phone && !tipsSeen} onClose={() => markSeen("tips")} label="Dicas">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <BotAvatar size={56} state="idle" mood="happy" />
            <div>
              <h2 className="font-display m-0 text-xl font-extrabold">Três dicas rápidas</h2>
              <p className="text-dim m-0 mt-0.5 text-[13px]">Cada post é um e-mail. Use como um.</p>
            </div>
          </div>
          {TIPS.map((t) => (
            <div key={t.title} className="flex items-center gap-3.5">
              <span className={chip}><PathIcon d={t.d} size={22} strokeWidth={2} /></span>
              <div>
                <div className="font-semibold">{t.title}</div>
                <div className="text-dim text-[13px]">{t.hint}</div>
              </div>
            </div>
          ))}
          <div className="flex gap-2.5">
            <button type="button" onClick={() => markSeen("tips")} className={`${ghost} w-[104px]`}>Pular</button>
            <button type="button" onClick={() => markSeen("tips")} className={primary}>Entendi</button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet open={phone && tipsSeen && !installSeen && canInstall} onClose={() => markSeen("install")} label="Instale no seu celular">
        <div className="flex flex-col gap-4">
          <h2 className="font-display m-0 text-lg font-extrabold">Instale no seu celular</h2>
          <div className="flex items-center gap-3.5">
            <span className="bg-side border-line flex size-16 flex-none items-center justify-center rounded-2xl border"><BotAvatar size={44} state="idle" mood="happy" /></span>
            <p className="text-dim m-0 leading-relaxed">Abre direto da tela inicial, em tela cheia.</p>
          </div>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            <li className="flex items-center gap-3">
              <span className="bg-[#1c1c1c] flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold">1</span>
              <span className="flex-1">Toque em Compartilhar</span>
              <PathIcon d="M12 3v12M8 7l4-4 4 4M5 12v8h14v-8" className="text-dim" />
            </li>
            <li className="flex items-center gap-3">
              <span className="bg-[#1c1c1c] flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold">2</span>
              <span className="flex-1">Escolha “Adicionar à Tela de Início”</span>
              <PathIcon d="M12 5v14M5 12h14" className="text-dim" />
            </li>
          </ol>
          <div className="flex gap-2.5">
            <button type="button" onClick={() => markSeen("install")} className={`${ghost} w-32`}>Agora não</button>
            <button type="button" onClick={() => markSeen("install")} className={primary}>Entendi</button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
