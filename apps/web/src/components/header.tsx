import { Link } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";

import { openSearch } from "@/lib/search-panel";

import { MenuButton } from "./mobile-nav";
import UserMenu from "./user-menu";

export default function Header() {
  const { data: session } = authClient.useSession();
  const links = [
    { to: "/", label: "Home" },
    { to: "/projetos", label: "Projetos" },
    { to: "/sobre", label: "Sobre" },
    { to: "/contato", label: "Contato" },
    { to: "/dashboard", label: "Dashboard" },
    // The author's tools show up once someone is signed in; the server still decides who may write.
    ...(session
      ? ([
          { to: "/rascunhos", label: "Meus posts" },
          { to: "/mensagens", label: "Mensagens" },
        ] as const)
      : []),
  ] as const;

  return (
    <div>
      <div className="flex flex-row items-center justify-between px-2 py-1">
        <MenuButton />
        <nav aria-label="Principal" className="hidden min-w-0 flex-wrap gap-x-4 text-lg md:flex">
          {links.map(({ to, label }) => {
            return (
              <Link key={to} to={to}>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={openSearch} className="text-muted-foreground hover:text-foreground rounded border px-2 py-0.5 text-xs">
            Buscar <kbd className="ml-1 hidden md:inline">Ctrl K</kbd>
          </button>
          <UserMenu />
        </div>
      </div>
      <hr />
    </div>
  );
}
