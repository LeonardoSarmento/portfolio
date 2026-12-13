import type { SVGProps } from "react";

/** The stroke icons of the design, drawn from their path data. Decorative unless a label is given. */
export function PathIcon({
  d,
  size = 18,
  strokeWidth = 1.8,
  ...props
}: { d: string; size?: number; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, "d">) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d={d} />
    </svg>
  );
}

export const ICON = {
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  posts: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5",
  projects: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
  about: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  contact: "M3 6h18v12H3zM3 7l9 7 9-7",
  archive: "M3 4h18v5H3zM5 9v10h14V9M10 13h4",
  write: "M4 20l1-5L16 4l4 4L9 19z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  sidebar: "M3 5h18v14H3zM9 5v14",
  chevrons: "M8 9l4-4 4 4M8 15l4 4 4-4",
  close: "M6 6l12 12M18 6L6 18",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  link: "M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1",
  clip: "M21 12l-9 9a6 6 0 01-9-9l9-9a4 4 0 016 6l-9 9a2 2 0 01-3-3l8-8",
  tag: "M3 12V3h9l9 9-9 9z",
  chart: "M5 20V11M12 20V4M19 20v-6M3 20h18",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01",
} as const;
