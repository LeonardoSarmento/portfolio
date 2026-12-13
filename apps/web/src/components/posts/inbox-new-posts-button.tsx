import { PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";

/** Phone: "N novos posts" at the top of the list; tapping it scrolls up to them. */
export function InboxNewPostsButton({ count, onShow }: { count: number; onShow: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onShow}
      className="bg-cta absolute top-[196px] left-1/2 z-10 flex min-h-11 -translate-x-1/2 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,.5)] md:hidden"
    >
      <PathIcon d="M12 19V5M6 11l6-6 6 6" size={16} strokeWidth={2} />
      {t("inbox.newPosts", count)}
    </button>
  );
}
