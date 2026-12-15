import { Image } from "@portfolio/ui/components/image";
import { portraitSources, usePortrait } from "@/lib/settings";
import { cn } from "@/lib/utils";

/**
 * The author's face (a square crop of the photo, head and shoulders), round. It marks whoever speaks as the
 * author: the byline of a post or project, the hero of the About page, the sheet you write to. The companion
 * cat (BotAvatar) stays for the guide and the system's own states.
 */
export function AuthorAvatar({ size = 40, className }: { size?: number; className?: string }) {
  const portrait = usePortrait();
  return (
    <Image
      src={portrait}
      sizes={`${size}px`}
      sources={portraitSources(portrait)}
      alt=""
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      className={cn("flex-none rounded-full object-cover", className)}
      style={{ width: size, height: size }}
    />
  );
}
