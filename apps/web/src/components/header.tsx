import { Link } from "@tanstack/react-router";

import UserMenu from "./user-menu";

export default function Header() {
  const links = [
    { to: "/", label: "Home" },
    { to: "/projetos", label: "Projetos" },
    { to: "/contato", label: "Contato" },
    { to: "/dashboard", label: "Dashboard" },
  ] as const;

  return (
    <div>
      <div className="flex flex-row items-center justify-between px-2 py-1">
        <nav aria-label="Principal" className="flex min-w-0 gap-3 overflow-x-auto text-base whitespace-nowrap md:gap-4 md:text-lg">
          {links.map(({ to, label }) => {
            return (
              <Link key={to} to={to}>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <UserMenu />
        </div>
      </div>
      <hr />
    </div>
  );
}
