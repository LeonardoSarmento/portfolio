import { cn } from "@/lib/utils";

/** One size for every filter chip of the site (post labels, project technologies): 24 px tall, 12 px text. */
export const filterChip = (active: boolean, className?: string) =>
  cn(
    "inline-flex h-6 flex-none items-center rounded-full border px-2.5 text-xs whitespace-nowrap transition-colors",
    active ? "border-signal text-signal-soft" : "border-line-3 text-soft hover:[@media(hover:hover)]:text-foreground",
    className,
  );

/** The scrolling row the chips live in: it fades at the edge instead of cutting the last chip. */
export const filterRow =
  "no-scrollbar border-line flex gap-1.5 overflow-x-auto border-b pl-4 pr-10 py-2.5 [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-40px),transparent)]";
