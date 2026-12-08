import { useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { SHORTCUT_GROUPS } from "@/lib/shortcuts";
import { toggleSidebar } from "@/lib/sidebar";

// Site-wide keyboard shortcuts and the help panel that lists them. The library ignores plain keys
// while someone types in a field, which is what the panel's footer promises. Navigation never
// animates (docs: Design → Movimento: keyboard actions do not animate).
export function GlobalShortcuts() {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [help, setHelp] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  // While the help panel is open the keys behind it stand down: the panel is modal, and a page
  // changing under it would leave it covering the new page.
  const behind = !help;
  useHotkey("C", () => void navigate({ to: "/contato" }), { enabled: behind, meta: { name: "Nova mensagem" } });
  useHotkey(["G", "I"], () => void navigate({ to: "/", search: {} }), { enabled: behind, meta: { name: "Ir para a caixa de entrada" } });
  useHotkey(["G", "P"], () => void navigate({ to: "/projetos" }), { enabled: behind, meta: { name: "Ir para Projetos" } });
  useHotkey("B", toggleSidebar, { enabled: behind, meta: { name: "Recolher barra lateral" } });
  // Writing a post needs a session; the server still decides who may write (ADR 0016).
  useHotkey("N", () => void navigate({ to: "/escrever" }), { enabled: behind && Boolean(session), meta: { name: "Escrever post" } });
  useHotkey("?", () => setHelp((open) => !open), { meta: { name: "Atalhos" } });

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (help && !el.open) {el.showModal();}
    if (!help && el.open) {el.close();}
  }, [help]);

  return (
    <dialog
      ref={dialog}
      aria-label="Atalhos de teclado"
      onClose={() => setHelp(false)}
      onClick={(event) => {
        if (event.target === dialog.current) {setHelp(false);}
      }}
      className="bg-card text-foreground m-auto mt-[10vh] w-[min(680px,calc(100vw-1.5rem))] rounded-xl border p-0 backdrop:bg-black/60"
    >
      <header className="flex items-center border-b px-5 py-3.5">
        <h2 className="font-heading flex-1 text-base font-extrabold">Atalhos de teclado</h2>
        <kbd className="rounded-md border border-b-2 bg-muted px-2 text-xs font-semibold">?</kbd>
      </header>
      <div className="grid gap-7 p-5 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="text-muted-foreground mb-2.5 text-[11px] tracking-wider uppercase">{group.title}</h3>
            <ul className="flex flex-col gap-3">
              {group.items.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5 text-sm">
                  <span className="flex-1">{item.label}</span>
                  <span className="flex gap-1">
                    {item.keys.map((key) => (
                      <kbd key={key} className="bg-muted min-w-4 rounded-md border border-b-2 px-2 text-center text-xs font-semibold">
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <footer className="text-muted-foreground border-t px-5 py-3 text-xs">
        Atalhos desativados enquanto você digita em um campo.
      </footer>
    </dialog>
  );
}
