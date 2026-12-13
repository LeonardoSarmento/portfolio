import { useHotkey } from "@tanstack/react-hotkeys";
import { useT } from "@/i18n/react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { useAuthorAccess } from "@/lib/author";
import { openContact, useContactSheet } from "@/lib/contact-sheet";
import { SHORTCUT_GROUPS } from "@/lib/shortcuts";
import { closeHelp, toggleHelp, useHelpOpen } from "@/lib/help-panel";
import { toggleSidebar } from "@/lib/sidebar";

/** A key cap, as drawn in the design: 2 px bottom border, 14 px minimum width. */
function Kbd({ children }: { children: string }) {
  return <kbd className="border-line-3 inline-block min-w-3.5 rounded-md border border-b-2 bg-snack px-2 py-0.5 text-center text-xs font-semibold text-foreground">{children}</kbd>;
}

// Site-wide keyboard shortcuts and the help panel that lists them. The library ignores plain keys
// while someone types in a field, which is what the panel's footer promises. Navigation never
// animates (docs: Design → Movimento: keyboard actions do not animate).
export function GlobalShortcuts() {
  const navigate = useNavigate();
  const t = useT();
  const { author: isAuthor } = useAuthorAccess();
  const help = useHelpOpen();
  const dialog = useRef<HTMLDialogElement>(null);

  // While the help panel is open the keys behind it stand down: the panel is modal, and a page
  // changing under it would leave it covering the new page.
  const contact = useContactSheet();
  const behind = !help && !contact.open;
  useHotkey("C", () => openContact(), { enabled: behind, meta: { name: t("shortcuts.newMessageShort") } });
  useHotkey(["G", "I"], () => void navigate({ to: "/posts", search: {} }), { enabled: behind, meta: { name: t("shortcuts.goInbox") } });
  useHotkey(["G", "P"], () => void navigate({ to: "/projetos" }), { enabled: behind, meta: { name: t("shortcuts.goProjects") } });
  useHotkey("B", toggleSidebar, { enabled: behind, meta: { name: t("shortcuts.collapseSidebar") } });
  // Writing a post is for the author only (and the server still decides who may write, ADR 0016).
  useHotkey("N", () => void navigate({ to: "/escrever" }), { enabled: behind && isAuthor, meta: { name: t("shortcuts.write") } });
  useHotkey("?", toggleHelp, { meta: { name: t("shortcuts.help") } });

  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (help && !el.open) {el.showModal();}
    if (!help && el.open) {el.close();}
  }, [help]);

  return (
    <dialog
      ref={dialog}
      aria-label={t("shortcuts.title")}
      onClose={closeHelp}
      onClick={(event) => {
        if (event.target === dialog.current) {closeHelp();}
      }}
      className="font-ui bg-card text-foreground border-line-2 m-0 mx-auto mt-20 w-[min(680px,calc(100vw-1.5rem))] rounded-[14px] border p-0 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/60 backdrop:backdrop-blur-[3px]"
    >
      <header className="border-line flex items-center border-b px-5 py-3.5">
        <h2 className="font-display m-0 flex-1 text-[17px] font-extrabold">{t("shortcuts.title")}</h2>
        <Kbd>?</Kbd>
      </header>
      <div className="grid gap-7 p-5 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="text-dim m-0 mb-2.5 text-[11px] font-normal tracking-[0.06em] uppercase">{t(group.title)}</h3>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {group.items.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5">
                  <span className="flex-1">{t(item.label)}</span>
                  <span className="flex gap-1">
                    {item.keys.map((key) => (
                      <Kbd key={key}>{key}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <footer className="text-dim border-line border-t px-5 py-3 text-xs">
        {t("shortcuts.disabledWhileTyping")}
      </footer>
    </dialog>
  );
}
