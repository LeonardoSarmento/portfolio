import { Link } from "@tanstack/react-router";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { BackgroundPicker } from "@/components/settings/background-picker";
import { CompanionPicker } from "@/components/settings/companion-picker";
import { GithubCard } from "@/components/settings/github-card";
import { PortraitCropper } from "@/components/settings/portrait-cropper";
import { PROFILE_GROUPS, ProfileForm } from "@/components/settings/profile-form";
import { SettingsNav } from "@/components/settings/settings-nav";
import type { SettingsGroup } from "@/components/settings/settings-nav";

const GROUPS: Array<SettingsGroup> = [
  {
    title: "Aparência",
    sections: [
      { id: "foto", label: "Foto" },
      { id: "companheiro", label: "Companheiro" },
      { id: "fundo", label: "Fundo animado" },
    ],
  },
  { title: "Perfil", sections: PROFILE_GROUPS.map((g) => ({ id: g.id, label: g.title })) },
  { title: "Conexões", sections: [{ id: "github", label: "GitHub" }] },
];

/** The author's settings: how the site looks (portrait, companion, background) and the facts about you that it shows. */
export function SettingsView() {
  return (
    <div className="font-ui relative isolate min-h-full text-sm">
      <AmbientBackground />
      <PageHeader
        trail={[{ label: "Painel", to: "/dashboard" }, { label: "Configurações" }]}
        meta={<span>Só você vê esta página</span>}
      >
        <Link to="/" className="border-line-3 text-foreground inline-flex h-8 items-center rounded-lg border px-3 text-[13px] active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover">Ver o Sobre</Link>
      </PageHeader>
      <div className="mx-auto w-full max-w-[1500px] px-5 py-8 md:px-10">
        <div className="mb-7">
          <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">Configurações</h1>
          <p className="text-dim m-0 max-w-[560px] leading-relaxed">Como o site aparece e os dados sobre você. O que você muda aqui vale no Sobre, no Contato, no currículo e nos posts.</p>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[176px_minmax(0,1fr)] lg:gap-10">
          <SettingsNav groups={GROUPS} />
          {/* The blocks flow into two columns when the content area is wide enough (a container query: the
              sidebar and the list take part of the window), and into one otherwise. */}
          <div className="@container flex min-w-0 flex-col gap-10">
            <div className="flex flex-col gap-5">
              <GroupTitle>Aparência</GroupTitle>
              <div className="@4xl:columns-2 @4xl:gap-5 flex flex-col gap-5 @4xl:block [&>section]:@4xl:mb-5">
                <PortraitCropper />
                <CompanionPicker />
                <BackgroundPicker />
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <GroupTitle>Perfil</GroupTitle>
              <ProfileForm />
            </div>
            <div className="flex flex-col gap-5">
              <GroupTitle>Conexões</GroupTitle>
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
