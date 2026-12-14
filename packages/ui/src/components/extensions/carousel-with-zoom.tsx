import * as React from "react";
import { CaretLeftIcon, CaretRightIcon, MagnifyingGlassPlusIcon, XIcon } from "@phosphor-icons/react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@ui-sdk/react/carousel";
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/react/dialog";
import { cn } from "cn";

import { Skeleton } from "../skeleton";

// Images in a carousel; a click opens the picture large, in a dialog, where it can be zoomed and the neighbours
// reached with the arrows. Built on ui-sdk's carousel and dialog (the portal's version used Radix and Embla).

export type CarouselImageZoomItem = { id: string; src: string; srcSet?: string; sizes?: string; alt: string };

export type CarouselImageZoomProps = {
  images: Array<CarouselImageZoomItem>;
  /** Turns the slides by themselves (it stops when the pointer or the keyboard is on the carousel). */
  autoPlay?: boolean;
  /** Milliseconds between slides. */
  autoPlayInterval?: number;
  className?: string;
  imageClassName?: string;
};

const navButton = "bg-background/80 text-foreground hover:bg-background absolute top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm disabled:opacity-40";

export function CarouselImageZoom({ images, autoPlay = false, autoPlayInterval = 4000, className, imageClassName }: CarouselImageZoomProps) {
  const [open, setOpen] = React.useState<number | null>(null);
  const [zoomed, setZoomed] = React.useState(false);
  const [loaded, setLoaded] = React.useState<Record<string, boolean>>({});
  const current = open === null ? null : images[open];
  const step = (by: number) => {
    setZoomed(false);
    setOpen((index) => (index === null ? index : (index + by + images.length) % images.length));
  };

  if (images.length === 0) {
    return null;
  }
  return (
    <>
      <Carousel aria-label="Imagens" className={cn("relative w-full", className)} defaultPlaying={autoPlay} interval={autoPlayInterval}>
        <CarouselViewport className="overflow-hidden rounded-lg">
          <CarouselContent>
            {images.map((image, index) => (
              <CarouselItem key={image.id}>
                <button
                  type="button"
                  onClick={() => {
                    setZoomed(false);
                    setOpen(index);
                  }}
                  aria-label={`Ampliar: ${image.alt}`}
                  className="group relative block w-full cursor-zoom-in"
                >
                  {loaded[image.id] ? null : <Skeleton className="absolute inset-0" />}
                  <img
                    src={image.src}
                    srcSet={image.srcSet}
                    sizes={image.sizes}
                    alt={image.alt}
                    loading="lazy"
                    onLoad={() => setLoaded((state) => ({ ...state, [image.id]: true }))}
                    className={cn("aspect-video w-full object-cover", imageClassName)}
                  />
                  <span aria-hidden="true" className="bg-background/70 absolute right-2 bottom-2 hidden rounded-full p-1.5 group-hover:block">
                    <MagnifyingGlassPlusIcon className="size-4" />
                  </span>
                </button>
              </CarouselItem>
            ))}
          </CarouselContent>
        </CarouselViewport>
        {images.length > 1 ? (
          <>
            <CarouselPrevious aria-label="Imagem anterior" className={cn(navButton, "left-2")}>
              <CaretLeftIcon aria-hidden="true" />
            </CarouselPrevious>
            <CarouselNext aria-label="Próxima imagem" className={cn(navButton, "right-2")}>
              <CaretRightIcon aria-hidden="true" />
            </CarouselNext>
          </>
        ) : null}
      </Carousel>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogBackdrop className="fixed inset-0 z-50 bg-black/70" />
        <DialogContent className="fixed inset-4 z-50 flex flex-col items-center justify-center gap-3 outline-none" onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {step(-1);}
          if (event.key === "ArrowRight") {step(1);}
        }}>
          <DialogTitle className="sr-only">{current?.alt ?? "Imagem"}</DialogTitle>
          <DialogDescription className="sr-only">Use as setas para trocar de imagem e clique na imagem para aproximar.</DialogDescription>
          {current ? (
            <div className="flex max-h-full max-w-full items-center justify-center overflow-auto">
              <img
                src={current.src}
                srcSet={current.srcSet}
                alt={current.alt}
                onClick={() => setZoomed((state) => !state)}
                className={cn("max-h-[calc(100svh-6rem)] max-w-full rounded-md object-contain transition-transform duration-200", zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in")}
              />
            </div>
          ) : null}
          <p className="text-sm text-white/80">{current ? `${current.alt} · ${(open ?? 0) + 1} de ${images.length}` : null}</p>
          {images.length > 1 ? (
            <>
              <button type="button" aria-label="Imagem anterior" onClick={() => step(-1)} className={cn(navButton, "left-2")}>
                <CaretLeftIcon aria-hidden="true" />
              </button>
              <button type="button" aria-label="Próxima imagem" onClick={() => step(1)} className={cn(navButton, "right-2")}>
                <CaretRightIcon aria-hidden="true" />
              </button>
            </>
          ) : null}
          <DialogClose aria-label="Fechar" className="bg-background/80 absolute top-2 right-2 flex size-8 items-center justify-center rounded-full border backdrop-blur-sm">
            <XIcon aria-hidden="true" />
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
}
