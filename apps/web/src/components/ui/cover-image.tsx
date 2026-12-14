import { Image } from "@portfolio/ui/components/image";
import type { ImageProps } from "@portfolio/ui/components/image";

import { coverVariants } from "@/lib/covers";

/**
 * A post's or project's cover. A cover that is one of the site's own prints is offered as AVIF and WebP at two widths
 * (a fraction of the JPEG's weight); one the author uploaded is drawn as it is. `sizes` says how wide the cover is drawn
 * (default: the full width of the screen), which is what lets a phone take the small file.
 */
export function CoverImage({ src, sizes = "100vw", ...props }: ImageProps) {
  const sources = coverVariants(src);
  return <Image {...props} src={src} sizes={sizes} sources={sources ?? undefined} />;
}
