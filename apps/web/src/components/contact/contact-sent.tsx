import { Link } from "@tanstack/react-router";

import { BotAvatar } from "@/components/ui/bot-avatar";
import { closeContact } from "@/lib/contact-sheet";

export function ContactSent({ onAgain }: { onAgain: () => void }) {
  return (
    <div aria-live="polite" className="px-[18px] py-14 text-center">
      <div className="mb-3 flex justify-center"><BotAvatar size={84} state="done" /></div>
      <h3 className="font-display m-0 mb-1.5 text-lg font-extrabold">Mensagem enviada</h3>
      <p className="text-dim m-0 mb-5">A resposta chega por e-mail. Enquanto isso, que tal ler um post?</p>
      <button
        type="button"
        onClick={onAgain}
        className="border-line-3 text-foreground h-9 rounded-lg border bg-transparent px-4 active:scale-[0.97]"
      >
        Escrever outra
      </button>
      <Link to="/posts" onClick={closeContact} className="bg-cta ml-2.5 inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold text-white active:scale-[0.97]">Ler os posts</Link>
    </div>
  );
}
