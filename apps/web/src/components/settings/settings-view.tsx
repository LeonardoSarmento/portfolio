import { Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/layout/page-header";
import { CompanionPicker } from "@/components/settings/companion-picker";
import { PortraitCropper } from "@/components/settings/portrait-cropper";
import { ProfileForm } from "@/components/settings/profile-form";
import { AmbientBackground } from "@/components/layout/ambient";

/** The author's settings: the portrait, the companion and the facts about you that the site shows. */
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
      <div className="mx-auto flex w-full max-w-[860px] flex-col gap-5 px-5 py-8 md:px-10">
        <div>
          <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">Configurações</h1>
          <p className="text-dim m-0 max-w-[560px] leading-relaxed">Os dados sobre você, a foto e o companheiro do site. O que você muda aqui vale no Sobre, no Contato, no currículo e nos posts.</p>
        </div>
        <PortraitCropper />
        <CompanionPicker />
        <ProfileForm />
      </div>
    </div>
  );
}
