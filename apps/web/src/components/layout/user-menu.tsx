import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@portfolio/ui/components/dropdown-menu";
import { useNavigate } from "@tanstack/react-router";

import { ICON, PathIcon } from "@/components/ui/path-icon";
import { useT } from "@/i18n/react";
import { authClient } from "@/lib/auth-client";

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("") || "•";

const LOGOUT = "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9";

/**
 * The account at the foot of the sidebar. The whole row opens a menu (the author's places and, last and in
 * red, "Sair"): signing out is never one stray click away, as it was when the chevron was the button.
 */
export function UserMenu({ name, email, collapsed, author }: { name: string; email: string; collapsed: boolean; author: boolean }) {
  const navigate = useNavigate();
  const t = useT();
  const go = (to: "/dashboard" | "/analytics" | "/configuracoes") => () => void navigate({ to });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // The name is the visible text (name and email), so it has to contain it: a voice-control user says what they read.
        aria-label={collapsed ? t("account.menuOf", name) : `${t("account.menuOf", name)} ${email}`}
        className={`hover:[@media(hover:hover)]:bg-selected flex items-center gap-2.5 rounded-xl text-left active:scale-[0.99] ${collapsed ? "size-10 justify-center" : "min-w-0 flex-1 p-1.5"}`}
      >
        <span aria-hidden="true" data-initials={initialsOf(name)} className="bg-line font-display flex size-[34px] flex-none items-center justify-center rounded-full text-[13px] font-extrabold before:content-[attr(data-initials)]" />
        {collapsed ? null : (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-semibold">{name}</span>
              <span className="text-dim block truncate text-xs">{email}</span>
            </span>
            <PathIcon d={ICON.chevrons} size={16} className="text-dim shrink-0" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-60 text-[13px]">
        <div className="px-2 py-2">
          <div className="truncate font-semibold">{name}</div>
          <div className="text-dim truncate text-xs">{email}</div>
        </div>
        <DropdownMenuSeparator />
        {author ? (
          <>
            <DropdownMenuItem onSelect={go("/dashboard")}><PathIcon d={ICON.info} size={16} />{t("nav.panel")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={go("/analytics")}><PathIcon d={ICON.chart} size={16} />{t("nav.analytics")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={go("/configuracoes")}><PathIcon d={ICON.settings} size={16} />{t("nav.settings")}</DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => void authClient.signOut({ fetchOptions: { onSuccess: () => void navigate({ to: "/" }) } })}
        >
          <PathIcon d={LOGOUT} size={16} />{t("account.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
