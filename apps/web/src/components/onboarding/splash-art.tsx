import { useId } from "react";

/** The wax seal: a rolled rim, a pressed face and the bot's mark cut into it, lit from the top left. */
export function Wax({ className }: { className?: string }) {
  // Two seals are drawn (the halves): each needs its own gradient ids.
  const uid = useId().replace(/:/g, "");
  const body = `wx-body-${uid}`;
  const face = `wx-face-${uid}`;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={body} cx=".36" cy=".3" r=".85"><stop offset="0" stopColor="#58c27d" /><stop offset=".5" stopColor="#228448" /><stop offset="1" stopColor="#0d4425" /></radialGradient>
        <radialGradient id={face} cx=".4" cy=".32" r=".8"><stop offset="0" stopColor="#3da363" /><stop offset=".7" stopColor="#1c733d" /><stop offset="1" stopColor="#14562c" /></radialGradient>
      </defs>
      <path d="M50 3c9 0 14 6 22 6s17 6 17 17-6 14-6 22 6 13 4 22-11 14-18 16-12 8-19 8-11-6-20-8-17-8-19-17 4-13 4-21-6-12-3-22S25 11 33 9s8-6 17-6z" fill={`url(#${body})`} />
      <path d="M50 3c9 0 14 6 22 6s17 6 17 17-6 14-6 22 6 13 4 22-11 14-18 16-12 8-19 8-11-6-20-8-17-8-19-17 4-13 4-21-6-12-3-22S25 11 33 9s8-6 17-6z" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1.2" />
      <circle cx="50" cy="51" r="33" fill={`url(#${face})`} stroke="#0d4425" strokeWidth="1.6" />
      <circle cx="50" cy="51" r="33" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1" transform="translate(0 1.4)" />
      {/* the mark, cut in: the lit lower edge is the offset copy */}
      <g transform="translate(0 1.6)" opacity=".55"><rect x="30" y="35" width="40" height="34" rx="11" fill="none" stroke="#7be39d" strokeWidth="3" /><rect x="39" y="45" width="5" height="11" rx="2.5" fill="#7be39d" /><rect x="56" y="45" width="5" height="11" rx="2.5" fill="#7be39d" /></g>
      <rect x="30" y="35" width="40" height="34" rx="11" fill="none" stroke="#0a3a1d" strokeWidth="3" />
      <rect x="39" y="45" width="5" height="11" rx="2.5" fill="#0a3a1d" /><rect x="56" y="45" width="5" height="11" rx="2.5" fill="#0a3a1d" />
    </svg>
  );
}
