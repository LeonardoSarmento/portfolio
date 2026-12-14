import { useT } from "@/i18n/react";
/** Phone: the save that failed, with a button to try it again. */
export function PostEditorFailureBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="mx-4 mt-3 flex items-center gap-3 rounded-xl border border-[#7f1d1d] bg-[#220d0d] px-3.5 py-3 text-[13px] leading-snug text-[#fecaca] md:hidden">
      <span className="min-w-0 flex-1">{message}</span>
      <button type="button" onClick={onRetry} className="h-9 flex-none rounded-lg border border-[#7f1d1d] px-3 font-semibold active:scale-[0.97]">{t("editor.retry")}</button>
    </div>
  );
}
