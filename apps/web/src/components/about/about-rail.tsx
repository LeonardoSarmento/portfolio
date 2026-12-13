import { card, railTitle } from "@/components/about/about-styles";
import { useT } from "@/i18n/react";
import { SectionBoundary } from "@/components/structure/section-boundary";
import { InstagramFeed } from "@/components/contact/instagram-feed";
import { outlineLink } from "@/lib/active-heading";
import { openContact } from "@/lib/contact-sheet";

export function AboutRail({ sections, active }: { sections: Array<[string, string]>; active: string | undefined }) {
  const t = useT();
  return (
    <aside aria-label={t("about.sideColumn")} className="sticky top-6 hidden max-h-[calc(100svh-120px)] w-[300px] flex-none flex-col gap-6 overflow-y-auto text-[13px] min-[1600px]:flex">
      <nav aria-label={t("about.indexRail")}>
        <h2 className={railTitle}>{t("about.onThisPage")}</h2>
        <div className="border-line flex flex-col gap-0.5 border-l">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} className={outlineLink(active === id)}>{label}</a>
          ))}
        </div>
      </nav>
      <SectionBoundary label="as fotos do Instagram"><InstagramFeed /></SectionBoundary>
      <section aria-label={t("contact.talkToMe")} className={`${card} flex flex-col gap-3`}>
        <h2 className="font-display m-0 text-[15px] font-extrabold">{t("contact.lets")}</h2>
        <p className="text-dim m-0 leading-normal">{t("about.railText")}</p>
        <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-9 w-fit items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">{t("contact.writeMessage")}</button>
      </section>
    </aside>
  );
}
