import { openSearch } from "@/lib/search-panel";
import { ICON, PathIcon } from "@/components/ui/path-icon";

/** Phone: the page title and the search button that opens the search over everything. */
export function InboxPhoneSearch({ online }: { online: boolean }) {
  return (
    <div className="px-4 pb-2.5 md:hidden">
      <h1 className="font-display m-0 mb-2 text-[26px] leading-[1.1] font-extrabold">Caixa de entrada</h1>
      <button
        type="button"
        onClick={openSearch}
        disabled={!online}
        className="border-line-2 bg-field text-dim flex h-11 w-full items-center gap-2 rounded-xl border px-3 text-left text-base"
      >
        <PathIcon d={ICON.search} strokeWidth={2} />
        {online ? "Buscar em tudo" : "Busca indisponível sem conexão"}
      </button>
    </div>
  );
}
