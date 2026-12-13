import { BotAvatar } from "@/components/ui/bot-avatar";
import { useT } from "@/i18n/react";
import { PathIcon } from "@/components/ui/path-icon";
import { clearQueue } from "@/lib/contact-queue";
import { closeContact } from "@/lib/contact-sheet";

export function ContactQueued({ subject }: { subject: string }) {
  const t = useT();
  return (
    <div aria-live="polite" className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <BotAvatar size={112} state="waiting" />
      <h3 className="font-display m-0 text-[28px] leading-tight font-extrabold">{t("contact.queuedTitle")}</h3>
      <p className="text-dim m-0 max-w-[300px] text-[15px] leading-relaxed">{t("contact.queuedText")}</p>
      <div className="border-warn-line bg-warn-bg flex w-full flex-col gap-1.5 rounded-[14px] border px-4 py-3.5 text-left">
        <div className="text-warn-soft flex items-center gap-2 text-xs font-semibold">
          <PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2" size={14} strokeWidth={2.4} />Aguardando conexão · 1 na fila
        </div>
        <div className="truncate font-semibold">{subject}</div>
      </div>
      <div className="mt-1.5 flex w-full flex-col gap-2.5">
        <button type="button" onClick={closeContact} className="bg-cta flex h-[52px] items-center justify-center rounded-[10px] text-base font-semibold text-white active:scale-[0.97]">{t("contact.closeContinue")}</button>
        <button type="button" onClick={clearQueue} className="border-line-3 text-foreground h-[52px] rounded-[10px] border bg-transparent text-base active:scale-[0.97]">{t("contact.cancelSend")}</button>
      </div>
    </div>
  );
}
