import { POSTS_PAGE } from "@portfolio/api/schemas/post-limits";
import { GithubLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { AboutFeatured } from "@/components/about/about-featured";
import { AboutGithub } from "@/components/about/about-github";
import { AboutHero } from "@/components/about/about-hero";
import { AboutList } from "@/components/about/about-list";
import { AboutPhotos } from "@/components/about/about-photos";
import { AboutPractices } from "@/components/about/about-practices";
import { AboutRail } from "@/components/about/about-rail";
import { AboutRecentPosts } from "@/components/about/about-recent-posts";
import { AboutResearch } from "@/components/about/about-research";
import { AboutSignature } from "@/components/about/about-signature";
import { section, SECTIONS } from "@/components/about/about-styles";
import { AboutTimeline } from "@/components/about/about-timeline";
import { AboutWork } from "@/components/about/about-work";
import { SectionBoundary } from "@/components/structure/section-boundary";
import { InstagramFeed } from "@/components/contact/instagram-feed";
import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { useProfile } from "@/lib/settings";
import { ABOUT } from "@/lib/about";
import { useT } from "@/i18n/react";
import { openContact } from "@/lib/contact-sheet";
import { useActiveHeading } from "@/lib/active-heading";
import { siteNow } from "@/lib/dates";
import { useRecentPosts } from "@/lib/posts";
import { projectsQueryOptions } from "@/lib/projects";

// The only screen with a staggered entrance (docs: Telas → Sobre): each block rises 8 px, 40 ms after the one
// before. It only moves (transform): a block that starts at opacity 0 is not painted yet, and the browser then
// counts the largest text as "shown" only after the animation (Lighthouse LCP went from 2 s to 6.8 s).
// Reduced motion keeps the blocks still.
const entrance = `
@keyframes about-enter { from { transform: translateY(8px); } }
.about-enter > * { animation: about-enter 300ms cubic-bezier(0.23, 1, 0.32, 1) both; }
.about-enter > *:nth-child(2) { animation-delay: 50ms; }
.about-enter > *:nth-child(3) { animation-delay: 90ms; }
.about-enter > *:nth-child(n + 4) { animation-delay: 120ms; }
@media (prefers-reduced-motion: reduce) { .about-enter > * { animation: none; } }
`;

/** Whole years since "YYYY-MM": "3+ anos". */
function yearsSince(month: string) {
  const [y, m] = month.split("-").map(Number);
  const now = siteNow();
  const months = (now.year - y!) * 12 + (now.month - m!);
  return Math.max(0, Math.floor(months / 12));
}

/** Design 14: the About page as a signed welcome e-mail, in the same three columns as the inbox. */
export function AboutView() {
  const t = useT();
  const profile = useProfile();
  const projects = useQuery(projectsQueryOptions);
  const recent = useRecentPosts().data ?? [];
  const featured = (projects.data ?? []).slice(0, 4);
  const years = yearsSince(ABOUT.careerStart);
  const contacts = [
    { label: "GitHub", value: "github.com/LeonardoSarmento", href: profile.links.github, icon: <GithubLogoIcon size={20} aria-hidden="true" /> },
    { label: "LinkedIn", value: "linkedin.com/in/leonardo-araujo-sarmento", href: profile.links.linkedin, icon: <LinkedinLogoIcon size={20} aria-hidden="true" /> },
    { label: "Gmail", value: profile.links.email ?? "", href: profile.links.email ? `mailto:${profile.links.email}` : null, icon: <EnvelopeSimpleIcon size={20} aria-hidden="true" /> },
    { label: "Instagram", value: "@leonardo.a.sarmento", href: profile.links.instagram, icon: <InstagramLogoIcon size={20} aria-hidden="true" /> },
  ];
  // Only the sections that are on the page are in the contents list.
  const sections = SECTIONS.filter(([id]) => (id === "posts" ? recent.length > 0 : id === "destaques" ? featured.length > 0 : true)).map(([id, label]): [string, string] => [id, t(label)]);
  const active = useActiveHeading(sections.map(([id]) => id));
  const stats: Array<[string, string]> = [
    [t("about.experience"), t("about.years", years)],
    [t("about.projects"), String(projects.data?.length ?? 0)],
    // The list is one page long: at the page's limit the real total is unknown, and with no list there is no number.
    ...(recent.length > 0 ? ([[t("about.posts"), recent.length >= POSTS_PAGE.max ? `${POSTS_PAGE.max}+` : String(recent.length)]] as Array<[string, string]>) : []),
  ];
  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <AboutList sections={sections} active={active} recent={recent} />

      <main className="relative isolate flex min-w-0 flex-1 flex-col overflow-y-auto">
        <AmbientBackground />
        <PageHeader
          trail={[{ label: t("nav.about") }, { label: profile.headline }]}
          meta={profile.availableFor ? <span className="text-signal-softer inline-flex items-center gap-2"><span aria-hidden="true" className="bg-signal size-1.5 rounded-full" />{t("contact.availableFor", profile.availableFor)}</span> : null}
        >
          <Link to="/curriculo" className="border-line-3 text-foreground inline-flex h-8 items-center rounded-lg border px-3 text-[13px] active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover max-sm:hidden">{t("about.resume")}</Link>
          <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold text-white active:scale-[0.97]">{t("contact.writeMessage")}</button>
        </PageHeader>
        <style href="about-entrance" precedence="default">{entrance}</style>
        <div className="mx-auto flex w-full max-w-[1240px] items-start gap-10 px-5 py-8 md:px-10">
          <article className="about-enter @container flex min-w-0 max-w-[960px] flex-1 flex-col gap-12 max-[1599px]:mx-auto min-[1600px]:max-w-[820px]">
            <AboutHero contacts={contacts} stats={stats} />

            <AboutWork />

            {recent.length > 0 ? <AboutRecentPosts posts={recent} /> : null}

            <AboutTimeline />

            <AboutPractices />

            {featured.length > 0 ? <AboutFeatured projects={featured} /> : null}

            <AboutGithub />

            <AboutResearch />

            <AboutPhotos className={section} />

            <div className="min-[1600px]:hidden"><SectionBoundary label="as fotos do Instagram"><InstagramFeed /></SectionBoundary></div>

            <AboutSignature contacts={contacts} />
          </article>

          {/* The right rail (wide screens): where you are, the latest photos, and a way to reach out. */}
          <AboutRail sections={sections} active={active} />
        </div>
      </main>
    </div>
  );
}
