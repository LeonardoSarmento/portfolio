import { Link } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import { ghostButton } from "@/components/about/about-styles";
import { Known } from "@/components/about/known";
import { AuthorAvatar } from "@/components/ui/author-avatar";
import { useProfile } from "@/lib/settings";
import { openContact } from "@/lib/contact-sheet";

export type AboutContact = { label: string; value: string; href: string | null; icon: React.ReactNode };

export function AboutHero({ contacts, stats }: { contacts: Array<AboutContact>; stats: Array<[string, string]> }) {
  const t = useT();
  const profile = useProfile();
  return (
    <>
      <div>
        {/* Hero: the cover carries the name, so the avatar, the name and the text share one left edge. */}
        <div
          data-testid="about-cover"
          className="dark text-foreground border-line relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-[18px] border bg-[linear-gradient(135deg,#14532d_0%,#0a2e18_45%,#0a0a0a_100%)] p-6 @xl:min-h-[300px] @xl:p-8"
        >
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)] bg-[length:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" />
          <div aria-hidden="true" className="absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,rgba(74,222,128,0.25),transparent_70%)]" />
          <div className="relative flex flex-col gap-5 @xl:flex-row @xl:items-end @xl:gap-6">
            <span className="bg-background border-background flex-none self-start rounded-full border-4 shadow-[0_10px_40px_rgba(0,0,0,0.45)]">
              <AuthorAvatar size={128} />
            </span>
            <div className="min-w-0 pb-1">
              <h1 className="font-display m-0 mb-2.5 text-[40px] leading-[1.05] font-extrabold tracking-tight text-balance @2xl:text-[52px]">{profile.name}</h1>
              <p className="text-soft m-0 mb-3 text-base @xl:text-lg"><Known value={profile.tagline} placeholder={t("about.phTagline")} /></p>
              <div data-testid="availability" className="text-signal-softer inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="bg-signal size-2 rounded-full" />
                  {t("contact.availableFor", "")}<Known value={profile.availableFor} placeholder={t("about.phAvailable")} />
                </span>
                <span aria-hidden="true" className="text-faint @max-xl:hidden">·</span>
                <span className="text-dim"><Known value={profile.city} placeholder={t("about.phCity")} /></span>
              </div>
            </div>
          </div>
        </div>
        {/* A phone gets a tidy block: the main action across the width, the two links side by side, the four contacts as equal tiles. */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 @xl:flex @xl:flex-wrap @xl:items-center">
          <button type="button" onClick={() => openContact()} data-press className="bg-cta col-span-2 inline-flex h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold text-white active:scale-[0.97] @xl:col-auto @xl:h-10">{t("contact.writeMessage")}</button>
          <Link to="/curriculo" data-press className={`${ghostButton} justify-center`}>{t("about.viewResume")}</Link>
          <Link to="/projetos" data-press className={`${ghostButton} justify-center`}>{t("about.viewProjects")}</Link>
          <span className="hidden flex-1 @xl:block" />
          <div className="col-span-2 grid grid-cols-4 gap-2 @xl:flex">
            {contacts.map((c) => c.href ? (
              <a key={c.label} href={c.href} target={c.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" aria-label={c.label} title={c.label} className="border-line-2 text-soft hover:text-foreground flex h-11 w-full items-center justify-center rounded-lg border hover:[@media(hover:hover)]:bg-row-hover @xl:size-10">{c.icon}</a>
            ) : null)}
          </div>
        </div>
        <p className="font-serif mt-7 mb-0 text-[20px] leading-[1.55]">
          <Known value={profile.intro} placeholder={t("about.phIntro")} />
        </p>
      </div>

      <dl className="border-line bg-card m-0 grid grid-cols-2 overflow-hidden rounded-[14px] border @xl:grid-cols-4 @xl:divide-x @xl:divide-[var(--line)]">
        <div className="border-line col-span-2 border-b px-4 py-3 @xl:col-span-1 @xl:border-b-0">
          <dt className="text-faint text-[11px] tracking-[0.06em] uppercase">{t("about.focus")}</dt>
          <dd className="m-0 mt-1 font-semibold"><Known value={profile.focus} placeholder={t("about.phFocus")} /></dd>
        </div>
        {stats.map(([label, value]) => (
          <div key={label} className="px-4 py-3">
            <dt className="text-faint text-[11px] tracking-[0.06em] uppercase">{label}</dt>
            <dd className="font-display m-0 mt-1 text-2xl font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
