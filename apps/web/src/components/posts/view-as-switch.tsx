
import { setPreviewAsVisitor, usePreviewAsVisitor } from "@/lib/view-as";
import { useAuthorAccess } from "@/lib/author";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/react";

/** The "Ver como" switch (Visitante / Autor), only for the author: a 200 ms pill slides between two 72 px segments. */
export function ViewAs() {
  const t = useT();
  const { canPreview } = useAuthorAccess();
  const author = !usePreviewAsVisitor();
  if (!canPreview) {return null;}
  const seg = (on: boolean) => cn("relative h-[26px] w-[72px] rounded-[7px] text-xs", on ? "text-foreground" : "text-dim");
  return (
    <div role="group" aria-label={t("viewAs.label")} className="bg-field-2 border-line-2 ml-1 flex flex-none items-center rounded-[9px] border p-0.5 whitespace-nowrap">
      <span className="text-faint px-2 text-[11px] max-2xl:sr-only">{t("viewAs.label")}</span>
      <div className="relative flex">
        <span data-pill aria-hidden="true" className="bg-line absolute top-0 left-0 h-[26px] w-[72px] rounded-[7px] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)]" style={{ transform: `translateX(${author ? 72 : 0}px)` }} />
        <button type="button" onClick={() => setPreviewAsVisitor(true)} aria-pressed={!author} className={seg(!author)}>
          {t("viewAs.visitor")}
        </button>
        <button type="button" onClick={() => setPreviewAsVisitor(false)} aria-pressed={author} className={seg(author)}>
          {t("viewAs.author")}
        </button>
      </div>
    </div>
  );
}
