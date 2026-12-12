import { Link } from "@tanstack/react-router";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PathIcon } from "@/components/ui/path-icon";
import { useIsPhone } from "@/lib/first-visit";
import { dismissSessionExpired, useSessionExpired } from "@/lib/session-expired";

/** Board 51: on the phone, the ended author session is a sheet over the screen with one way out: "Entrar". */
export function SessionExpiredSheet() {
  const phone = useIsPhone();
  const expired = useSessionExpired();
  return (
    <BottomSheet open={phone && expired} onClose={dismissSessionExpired} label="Sua sessão expirou">
      <div className="flex flex-col gap-4">
        <h2 className="font-display m-0 text-lg font-extrabold">Sua sessão expirou</h2>
        <div className="flex items-center gap-3.5">
          <span className="text-warn-soft flex size-11 flex-none items-center justify-center rounded-xl bg-[#1c1c1c]">
            <PathIcon d="M7 11h10a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2v-6a2 2 0 012-2zM8 11V8a4 4 0 018 0v3" size={22} strokeWidth={2} />
          </span>
          <p className="text-dim m-0 leading-relaxed">Por segurança, entre de novo para continuar. O que você já salvou continua no servidor.</p>
        </div>
        <Link to="/login" onClick={dismissSessionExpired} className="bg-cta flex h-12 items-center justify-center rounded-[10px] font-semibold text-white active:scale-[0.97]">Entrar</Link>
      </div>
    </BottomSheet>
  );
}
