import { card, railTitle } from "@/components/about/about-styles";
import { SectionBoundary } from "@/components/structure/section-boundary";
import { InstagramFeed } from "@/components/contact/instagram-feed";
import { outlineLink } from "@/lib/active-heading";
import { openContact } from "@/lib/contact-sheet";

export function AboutRail({ sections, active }: { sections: Array<[string, string]>; active: string | undefined }) {
  return (
    <aside aria-label="Coluna lateral" className="sticky top-6 hidden max-h-[calc(100svh-120px)] w-[300px] flex-none flex-col gap-6 overflow-y-auto text-[13px] min-[1600px]:flex">
      <nav aria-label="Índice">
        <h2 className={railTitle}>Nesta página</h2>
        <div className="border-line flex flex-col gap-0.5 border-l">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} className={outlineLink(active === id)}>{label}</a>
          ))}
        </div>
      </nav>
      <SectionBoundary label="as fotos do Instagram"><InstagramFeed /></SectionBoundary>
      <section aria-label="Fale comigo" className={`${card} flex flex-col gap-3`}>
        <h2 className="font-display m-0 text-[15px] font-extrabold">Vamos conversar?</h2>
        <p className="text-dim m-0 leading-normal">Escreva por aqui. A resposta chega por e-mail.</p>
        <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-9 w-fit items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">Escrever mensagem</button>
      </section>
    </aside>
  );
}
