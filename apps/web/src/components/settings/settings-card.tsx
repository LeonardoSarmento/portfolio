import type { ReactNode } from "react";

import { PathIcon } from "@/components/ui/path-icon";

/**
 * One block of the settings screen: an icon, what the block is and what it changes on the site, then
 * its controls. `id` is the anchor the side navigation scrolls to; `title` also names the region.
 */
export function SettingsCard({ id, icon, title, text, children, className = "" }: { id: string; icon: string; title: string; text: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-label={title} className={`border-line bg-card/70 scroll-mt-6 break-inside-avoid overflow-hidden rounded-2xl border shadow-[0_12px_40px_rgba(0,0,0,0.25)] backdrop-blur-sm ${className}`}>
      <header className="border-line flex items-start gap-3.5 border-b px-5 py-4">
        <span aria-hidden="true" className="text-signal-soft bg-signal/10 flex size-9 flex-none items-center justify-center rounded-[10px]">
          <PathIcon d={icon} size={18} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <h2 className="font-display m-0 text-[15px] leading-tight font-extrabold">{title}</h2>
          <p className="text-dim m-0 mt-1 text-[13px] leading-normal">{text}</p>
        </div>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}
