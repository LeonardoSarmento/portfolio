import { ThumbsUp } from "lucide-react";

/** The portfolio mark: the green thumbs-up of the legacy site's favicon, on a dark tile. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-[28%] bg-neutral-950 text-green-500 ring-1 ring-green-500/30"
    >
      <ThumbsUp style={{ width: size * 0.58, height: size * 0.58 }} strokeWidth={2} />
    </span>
  );
}
