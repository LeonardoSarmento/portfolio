import { Link } from "@tanstack/react-router";

import type { AboutContact } from "@/components/about/about-hero";
import { AuthorAvatar } from "@/components/ui/author-avatar";
import { openContact } from "@/lib/contact-sheet";

export function AboutSignature({ contacts }: { contacts: Array<AboutContact> }) {
  return (
    <footer aria-label="Assinatura" className="border-callout-line bg-callout rounded-[16px] border p-5">
      <div className="flex flex-wrap items-center gap-4">
        <AuthorAvatar size={44} />
        <div className="min-w-0 flex-1">
          <div className="font-display text-xl font-extrabold">Vamos conversar?</div>
          <div className="text-signal-softer text-[13px]">Escreva por aqui ou chame por onde preferir: a resposta chega por e-mail.</div>
        </div>
        <Link to="/curriculo" data-press className="border-line-3 inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover">Currículo (PDF)</Link>
        <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-semibold text-white active:scale-[0.97]">Responder</button>
      </div>
      <ul className="m-0 mt-4 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 @xl:grid-cols-2">
        {contacts.filter((c) => c.href).map((c) => (
          <li key={c.label} className="min-w-0">
            <a
              href={c.href ?? undefined}
              target={c.href?.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              className="border-line-2 bg-background/50 flex min-h-[60px] items-center gap-3 rounded-xl border px-4 py-2.5 hover:[@media(hover:hover)]:bg-row-hover"
            >
              <span className="bg-line flex size-9 flex-none items-center justify-center rounded-lg">{c.icon}</span>
              <span className="min-w-0 flex-1">
                <b className="block font-semibold">{c.label}</b>
                <span className="text-dim block truncate text-xs">{c.value}</span>
              </span>
              <span aria-hidden="true" className="text-dim">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
