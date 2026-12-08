import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/bot-avatar";

/** Left column shared by the posts and projects views. */
export function SideNav({ children }: { children?: ReactNode }) {
  return (
    <nav className="border-r p-3 text-sm">
      <div className="mb-3 flex items-center gap-2 px-2">
        <BotAvatar size={28} />
        <span className="font-heading font-semibold">Leonardo</span>
      </div>
      <Link
        to="/"
        search={{}}
        className="block rounded px-2 py-1.5 font-medium"
      >
        Caixa de entrada
      </Link>
      <Link to="/projetos" className="block rounded px-2 py-1.5 data-[status=active]:bg-muted">
        Projetos
      </Link>
      <Link to="/sobre" className="block rounded px-2 py-1.5 data-[status=active]:bg-muted">
        Sobre
      </Link>
      {children}
    </nav>
  );
}
