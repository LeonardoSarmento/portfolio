import type { CSSProperties, ImgHTMLAttributes } from "react";

import { cn } from "../lib/utils";

type NativeImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "height" | "loading" | "width">;

export type ImageProps = NativeImageProps & {
  alt: string;
  decoding?: ImgHTMLAttributes<HTMLImageElement>["decoding"];
  fetchPriority?: ImgHTMLAttributes<HTMLImageElement>["fetchPriority"];
  /** Fills a `relative` parent (absolutely positioned), for images whose box is set by the parent. */
  fill?: boolean;
  height?: number | string;
  loading?: ImgHTMLAttributes<HTMLImageElement>["loading"];
  /** The image is part of the first screen (the LCP candidate): fetched at once, at high priority, never lazy. */
  priority?: boolean;
  /** Other encodings of the same picture, best first (AVIF, then WebP): the browser takes the first it understands and falls back to `src`. */
  sources?: ReadonlyArray<{ type: string; srcSet: string }>;
  /** Candidates of different widths for `src` (`url 480w, url 960w`), picked by `sizes`. */
  srcSet?: string;
  sizes?: string;
  src: string;
  width?: number | string;
};

function resolveImageSizes(props: Pick<ImageProps, "fill" | "sizes" | "width">): string | undefined {
  if (props.sizes) {
    return props.sizes;
  }
  if (props.fill) {
    return "100vw";
  }
  const numericWidth = Number(props.width);
  return Number.isNaN(numericWidth) || props.width === undefined ? undefined : `${numericWidth}px`;
}

function resolveImageStyle(props: Pick<ImageProps, "fill" | "style">): CSSProperties {
  if (props.fill) {
    return { position: "absolute", inset: 0, width: "100%", height: "100%", ...props.style };
  }
  return { ...props.style };
}

/**
 * The site's image. It carries the defaults that keep a page fast and still: below the fold it is lazy and decoded off the
 * main thread; with `priority` (the first screen) it is eager and high priority; width and height are passed through so
 * the browser reserves the box before the file arrives (no layout shift). With `sources` it draws a <picture> that offers
 * AVIF/WebP, and `srcSet` + `sizes` let the browser pick the width that fits.
 */
function Image(props: ImageProps & { ref?: React.Ref<HTMLImageElement> }) {
  const { alt, className, decoding, fetchPriority, fill, height, loading, priority, ref, sizes, sources, src, srcSet, style, width, ...restProps } = props;

  const resolvedSizes = resolveImageSizes({ fill, sizes, width });
  const image = (
    <img
      {...restProps}
      ref={ref}
      alt={alt}
      className={cn("block max-w-full", className)}
      // Always off the main thread: "sync" would hold the page still while a large picture is decoded.
      decoding={decoding ?? "async"}
      fetchPriority={fetchPriority ?? (priority ? "high" : "auto")}
      height={fill ? undefined : height}
      loading={loading ?? (priority ? "eager" : "lazy")}
      sizes={resolvedSizes}
      src={src}
      srcSet={srcSet}
      style={resolveImageStyle({ fill, style })}
      width={fill ? undefined : width}
    />
  );

  if (!sources || sources.length === 0) {
    return image;
  }
  // `contents`: the <picture> takes no box of its own, so the image lays out exactly as a bare <img> would.
  return (
    <picture className="contents">
      {sources.map((source) => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={resolvedSizes} />
      ))}
      {image}
    </picture>
  );
}

Image.displayName = "Image";

export { Image };
