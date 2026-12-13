import { Link } from "@tanstack/react-router";

import { useI18n } from "@/i18n/react";
import { NotFoundState } from "@/components/ui/states";
import { shortDay } from "@/lib/dates";
import { usePosts } from "@/lib/posts";

/** A page or record that does not exist (design 15, "E-mail não encontrado"). */
export function NotFound({ title, hint }: { title: string; hint?: string }) {
  return <NotFoundState title={title} hint={hint} />;
}

/**
 * Board 50: on the phone the missing post also offers the most recent one, so the person is not left
 * at a dead end. Used where the post list is already loaded (inside the inbox).
 */
export function PostNotFound({ title, hint }: { title: string; hint?: string }) {
  const { t, locale } = useI18n();
  const { data: posts } = usePosts();
  const recent = posts[0];
  return (
    <>
      <NotFoundState title={title} hint={hint} />
      {recent ? (
        <div className="md:hidden">
          <div className="text-dim bg-background px-4 pt-3 pb-1.5 text-[11px] tracking-[0.06em] uppercase">{t("states.recent")}</div>
          <Link to="/posts/$slug" params={{ slug: recent.slug }} search={{}} className="border-line flex flex-col gap-1 border-b px-4 py-3.5">
            <div className="flex items-center gap-2">
              <b className="min-w-0 flex-1 truncate font-semibold">{recent.from}</b>
              <span className="text-dim shrink-0 text-xs tabular-nums">{shortDay(recent.date, locale)}</span>
            </div>
            <div className="truncate font-semibold">{recent.subject}</div>
            <div className="text-dim line-clamp-2 text-[13px] leading-normal">{recent.preview}</div>
          </Link>
        </div>
      ) : null}
    </>
  );
}
