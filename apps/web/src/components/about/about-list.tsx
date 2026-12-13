import { Link } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import { railTitle } from "@/components/about/about-styles";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { useProfile } from "@/lib/settings";
import { outlineLink } from "@/lib/active-heading";
import { openContact } from "@/lib/contact-sheet";
import { shortDay } from "@/lib/dates";
import type { Post } from "@/lib/posts";

export function AboutList({ sections, active, recent }: { sections: Array<[string, string]>; active: string | undefined; recent: Array<Post> }) {
  const t = useT();
  const profile = useProfile();
  return (
    <section aria-label={t("about.listLabel")} className="border-line hidden w-[340px] min-w-0 flex-none flex-col overflow-y-auto border-r md:flex">
      <header className="border-line flex h-[57px] flex-none items-center border-b px-4">
        <h2 className="font-display m-0 text-lg font-extrabold">{t("nav.about")}</h2>
      </header>
      <div className="bg-selected border-line border-l-signal flex flex-col gap-1 border-b border-l-[3px] px-4 py-3.5">
        <div className="flex items-center gap-2"><b className="flex-1 font-semibold">Leonardo Sarmento</b><span className="text-dim text-xs">{t("about.pinned")}</span></div>
        <div className="font-semibold">{profile.headline}</div>
        <div className="text-dim text-xs leading-normal">{profile.tagline ?? "[Uma linha: o que você faz e no que está focado agora.]"}</div>
      </div>
      <Link to="/curriculo" className="border-line hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-1 border-b px-4 py-3.5">
        <div className="flex items-center gap-2">
          <b className="flex-1 font-semibold">Leonardo Sarmento</b>
          <span className="text-dim flex items-center gap-1 text-xs"><PathIcon d={ICON.clip} size={13} strokeWidth={2} />1</span>
        </div>
        <div className="font-semibold">{t("about.resume")}</div>
        <div className="text-dim text-xs">curriculo.pdf · sempre atualizado</div>
      </Link>
      <nav aria-label={t("about.indexList")} className="border-line border-b px-4 py-4 min-[1600px]:hidden">
        <h2 className={railTitle}>{t("about.onThisPage")}</h2>
        <div className="border-line flex flex-col gap-0.5 border-l text-[13px]">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} className={outlineLink(active === id)}>{label}</a>
          ))}
        </div>
      </nav>
      {recent.length > 0 ? (
        <>
          <div className="text-faint px-4 pt-4 pb-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase">{t("about.recentPosts")}</div>
          {recent.slice(0, 4).map((post) => (
            <Link key={post.slug} to="/posts/$slug" params={{ slug: post.slug }} className="border-line hover:[@media(hover:hover)]:bg-row-hover flex flex-col gap-1 border-b px-4 py-3">
              <div className="flex items-center gap-2"><b className="flex-1 truncate font-semibold">{post.subject}</b><span className="text-dim text-xs">{shortDay(post.date)}</span></div>
              <div className="text-dim line-clamp-2 text-xs leading-normal">{post.preview}</div>
            </Link>
          ))}
        </>
      ) : null}
      <div className="border-line mt-auto flex flex-col gap-2 border-t px-4 py-4">
        <div className="text-faint text-[11px] font-semibold tracking-[0.08em] uppercase">{t("contact.talkToMe")}</div>
        <button type="button" onClick={() => openContact()} className="bg-cta inline-flex h-9 w-fit items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">{t("contact.writeMessage")}</button>
      </div>
    </section>
  );
}
