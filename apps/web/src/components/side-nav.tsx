import { FolderOpenIcon, TrayIcon, UserIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { useSidebarCollapsed } from "@/lib/sidebar";

const item = "flex items-center gap-2 rounded px-2 py-1.5 data-[status=active]:bg-muted";

/**
 * Left column shared by the posts, projects and about views. B collapses it to a rail of icons
 * (the width is the --side-w variable the views read); a collapsed link keeps its name in
 * `aria-label` and `title`, and the extra content (the labels) is hidden.
 */
export function SideNav({ children }: { children?: ReactNode }) {
  const collapsed = useSidebarCollapsed();
  const label = (text: string) => (collapsed ? { "aria-label": text, title: text } : {});
  return (
    <nav aria-label="Pastas" data-collapsed={collapsed} className="border-r p-3 text-sm">
      <div className={`mb-3 flex items-center gap-2 px-2 ${collapsed ? "justify-center px-0" : ""}`}>
        <BotAvatar size={28} />
        {collapsed ? null : <span className="font-heading font-semibold">Leonardo</span>}
      </div>
      <Link to="/" search={{}} className={`${item} font-medium ${collapsed ? "justify-center" : ""}`} {...label("Caixa de entrada")}>
        <TrayIcon size={18} aria-hidden="true" />
        {collapsed ? null : "Caixa de entrada"}
      </Link>
      <Link to="/projetos" className={`${item} ${collapsed ? "justify-center" : ""}`} {...label("Projetos")}>
        <FolderOpenIcon size={18} aria-hidden="true" />
        {collapsed ? null : "Projetos"}
      </Link>
      <Link to="/sobre" className={`${item} ${collapsed ? "justify-center" : ""}`} {...label("Sobre")}>
        <UserIcon size={18} aria-hidden="true" />
        {collapsed ? null : "Sobre"}
      </Link>
      {collapsed ? null : children}
    </nav>
  );
}
