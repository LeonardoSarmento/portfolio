import { Link } from "@tanstack/react-router";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { BackgroundPicker } from "@/components/settings/background-picker";
import { CompanionPicker } from "@/components/settings/companion-picker";
import { GithubCard } from "@/components/settings/github-card";
import { PortraitCropper } from "@/components/settings/portrait-cropper";
import { PROFILE_GROUPS, ProfileForm } from "@/components/settings/profile-form";
import { SettingsNav } from "@/components/settings/settings-nav";
import { useT } from "@/i18n/react";
import type { Translate } from "@/i18n/translate";
import type { SettingsGroup } from "@/components/settings/settings-nav";

const groupsFor = (t: Translate): Array<SettingsGroup> => [
  {
    title: t("settings.groupAppearance"),
    sections: [
      { id: "foto", label: t("settings.navPhoto") },
      { id: "companheiro", label: t("settings.navCompanion") },
      { id: "fundo", label: t("settings.navBackground") },
    ],
  },
  { title: t("settings.groupProfile"), sections: PROFILE_GROUPS.map((g) => ({ id: g.id, label: t(g.title) })) },
  { title: t("settings.groupConnections"), sections: [{ id: "github", label: t("settings.profile.github") }] },
];

/** The author's settings: how the site looks (portrait, companion, background) and the facts about you that it shows. */
export function SettingsView() {
  const t = useT();
  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader
        trail={[{ label: t("settings.crumbPanel"), to: "/dashboard" }, { label: t("settings.crumbSettings") }]}
        meta={<span>{t("settings.onlyYou")}</span>}
      >
        <Link to="/" className="border-line-3 text-foreground inline-flex h-8 items-center rounded-lg border px-3 text-[13px] active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover">{t("settings.viewAbout")}</Link>
      </PageHeader>
      <div className="mx-auto w-full max-w-[1500px] px-5 py-8 md:px-10">
        <div className="mb-7">
          <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">{t("settings.title")}</h1>
          <p className="text-dim m-0 max-w-[560px] leading-relaxed">{t("settings.intro")}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[176px_minmax(0,1fr)] lg:gap-10">
          <SettingsNav groups={groupsFor(t)} />
          {/* The blocks flow into two columns when the content area is wide enough (a container query: the
              sidebar and the list take part of the window), and into one otherwise. */}
          <div className="@container flex min-w-0 flex-col gap-10">
            <div className="flex flex-col gap-5">
              <GroupTitle>{t("settings.groupAppearance")}</GroupTitle>
              <div className="@4xl:columns-2 @4xl:gap-5 flex flex-col gap-5 @4xl:block [&>section]:@4xl:mb-5">
                <PortraitCropper />
                <CompanionPicker />
                <BackgroundPicker />
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <GroupTitle>{t("settings.groupProfile")}</GroupTitle>
              <ProfileForm />
            </div>
            <div className="flex flex-col gap-5">
              <GroupTitle>{t("settings.groupConnections")}</GroupTitle>
              <GithubCard />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GroupTitle({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <span className="text-faint text-[11px] font-semibold tracking-[0.1em] uppercase">{children}</span>
      <span className="bg-line h-px flex-1" />
    </div>
  );
}
