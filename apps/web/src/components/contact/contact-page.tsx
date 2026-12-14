import { Image } from "@portfolio/ui/components/image";
import { ArrowUpRightIcon, EnvelopeSimpleIcon, GithubLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, MapPinIcon } from "@phosphor-icons/react";
import { useT } from "@/i18n/react";
import { toast } from "@portfolio/ui/components/toast";
import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { AuthorAvatar } from "@/components/ui/author-avatar";
import { SectionBoundary } from "@/components/structure/section-boundary";
import { InstagramFeed } from "@/components/contact/instagram-feed";
import { useProfile } from "@/lib/settings";
import { useAboutPhotos } from "@/lib/about-photos";
import { openContact } from "@/lib/contact-sheet";

const card = "border-line bg-card rounded-[16px] border";
const cta = "bg-cta inline-flex h-11 items-center justify-center rounded-[10px] px-5 text-sm font-semibold text-white transition-transform active:scale-[0.97]";
const ghost = "border-line-3 text-soft hover:text-foreground inline-flex h-11 items-center justify-center rounded-[10px] border px-4 text-sm transition-colors active:scale-[0.97]";

type Social = { label: string; handle: string; href: string; icon: ReactNode; external: boolean };

/** What to show after the site name: "@leonardo.a.sarmento", "in/leonardo-araujo-sarmento", "LeonardoSarmento". */
const handleOf = (href: string, prefix = "") => `${prefix}${new URL(href).pathname.replaceAll(/^\/+|\/+$/g, "")}`;

/**
 * The Contato screen (after leosarmento.com/contact): its own page, not a window over the inbox. The
 * left column is one aligned stack (who, how to reach, where); the right is the invitation to write,
 * with the same "Nova mensagem" sheet every screen can open. Both columns are as tall as the screen.
 */
export function ContactPage() {
  const t = useT();
  const profile = useProfile();
  const photo = (useAboutPhotos().data ?? [])[0];
  const email = profile.links.email;
  const { instagram, linkedin, github } = profile.links;
  const candidates: Array<Social | null> = [
    instagram ? { label: "Instagram", handle: handleOf(instagram, "@"), href: instagram, icon: <InstagramLogoIcon size={20} aria-hidden="true" />, external: true } : null,
    linkedin ? { label: "LinkedIn", handle: handleOf(linkedin), href: linkedin, icon: <LinkedinLogoIcon size={20} aria-hidden="true" />, external: true } : null,
    github ? { label: "GitHub", handle: handleOf(github), href: github, icon: <GithubLogoIcon size={20} aria-hidden="true" />, external: true } : null,
    email ? { label: "Gmail", handle: email, href: `mailto:${email}`, icon: <EnvelopeSimpleIcon size={20} aria-hidden="true" />, external: false } : null,
  ];
  const socials = candidates.filter((s): s is Social => s !== null);

  const copyEmail = async () => {
    if (!email) {return;}
    try {
      await navigator.clipboard.writeText(email);
      toast.success("E-mail copiado");
    } catch {
      toast.error(t("contact.copyEmailFailed"));
    }
  };

  return (
    <main data-testid="contact-page" className="font-ui relative isolate flex h-full min-h-0 flex-col overflow-y-auto text-sm [scrollbar-gutter:stable]">
      <AmbientBackground />
      <PageHeader trail={[{ label: t("nav.contact") }]} meta={profile.availableFor ? <span>{t("contact.availableFor", profile.availableFor)}</span> : undefined} />
      <div className="mx-auto grid w-full max-w-[1240px] flex-none grid-cols-1 gap-5 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 md:p-10">
        <div className="flex flex-col gap-5">
          <header>
            <p className="text-signal-soft m-0 mb-2 text-xs font-semibold tracking-[0.08em] uppercase">{t("contact.talkToMe")}</p>
            <h1 className="font-display m-0 text-[34px] leading-tight font-extrabold">{t("contact.title")}</h1>
            <p className="text-dim m-0 mt-3 text-[15px] leading-relaxed">
              {t("contact.intro")}
            </p>
            <div className="text-dim mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
              {profile.availableFor ? (
                <span className="text-signal-softer inline-flex items-center gap-2">
                  <span aria-hidden="true" className="bg-signal size-2 rounded-full" />
                  {t("contact.availableFor", profile.availableFor)}
                </span>
              ) : null}
              {profile.city ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon size={14} aria-hidden="true" />
                  {profile.city}
                </span>
              ) : null}
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => openContact()} data-press className={cta}>{t("contact.writeMessage")}</button>
              {email ? <button type="button" onClick={() => void copyEmail()} data-press className={ghost}>{t("contact.copyEmail")}</button> : null}
            </div>
          </header>

          <section className={`${card} overflow-hidden`} aria-label={t("contact.social")}>
            <h2 className="text-faint m-0 px-5 pt-4 pb-2 text-[11px] font-semibold tracking-[0.08em] uppercase">{t("contact.social")}</h2>
            <ul className="m-0 list-none p-0">
              {socials.map((s) => (
                <li key={s.label} className="border-line border-t first:border-t-0">
                  <a
                    href={s.href}
                    target={s.external ? "_blank" : undefined}
                    rel={s.external ? "noopener noreferrer" : undefined}
                    data-press
                    className="hover:[@media(hover:hover)]:bg-row-hover focus-visible:ring-signal group flex items-center gap-3.5 px-5 py-3.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset"
                  >
                    <span className="bg-line flex size-10 flex-none items-center justify-center rounded-full">{s.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{s.label}</span>
                      <span className="text-dim block truncate text-[13px]">{s.handle}</span>
                    </span>
                    <ArrowUpRightIcon size={16} aria-hidden="true" className="text-faint group-hover:text-foreground flex-none transition-colors" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex flex-col gap-5">
        <section aria-label={t("contact.letsLabel")} className="border-line bg-card/40 relative isolate flex min-h-[320px] flex-1 flex-col items-center justify-center gap-4 overflow-hidden rounded-[16px] border px-6 py-9 text-center backdrop-blur-[2px] md:min-h-[360px]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_38%,rgba(74,222,128,0.14),transparent_70%)]" />
          {photo ? (
            <Image priority src={photo.url} alt={photo.alt} width={420} height={260} className="border-line h-[260px] w-full max-w-[420px] rounded-xl border object-cover shadow-[0_12px_40px_rgba(0,0,0,0.4)]" />
          ) : (
            <AuthorAvatar size={148} className="border-line-2 border shadow-[0_0_60px_rgba(74,222,128,0.12)]" />
          )}
          <h2 className="font-display m-0 text-[26px] leading-tight font-extrabold">{t("contact.lets")}</h2>
          <p className="text-dim m-0 max-w-[380px] text-[15px] leading-relaxed">
            {t("contact.letsText")}
          </p>
          <button type="button" onClick={() => openContact()} data-press className={cta}>{t("contact.writeMessage")}</button>
          <span className="text-faint text-xs">
            {t("contact.orPress")} <kbd className="border-line-3 rounded-sm border px-1.5 py-px">C</kbd> {t("contact.anyScreen")}
          </span>
        </section>
        </div>
        <div className="md:col-span-2"><SectionBoundary label="as fotos do Instagram"><InstagramFeed /></SectionBoundary></div>
        <p className="text-faint m-0 text-xs md:col-span-2">{t("contact.madeWith")}</p>
      </div>
    </main>
  );
}
