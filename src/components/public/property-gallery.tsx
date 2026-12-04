"use client";

import { CaretLeftIcon, CaretRightIcon, ImagesIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

import { PropertyImage } from "@/components/public/property-image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { isIllustration } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Photo = { id: string; storage_path: string };

/**
 * Photo-first gallery: one large photo with up to four beside it, and a
 * viewer: a swipe carousel (arrows on the photo, arrow keys, dots below with
 * the current one filled). Every photo fills the same frame.
 */
export function PropertyGallery({ photos: allPhotos, name }: { photos: Photo[]; name: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  // The viewer opens from the gallery's own buttons (not a DialogTrigger), so
  // remember which one was used and return keyboard focus there on close.
  const opener = useRef<HTMLElement | null>(null);
  // Old drawn illustrations are not shown as photos.
  const photos = allPhotos.filter((p) => !isIllustration(p.storage_path));

  if (!photos.length) {
    return (
      <div className="relative flex aspect-[16/9] items-center md:aspect-[3/1] justify-center overflow-hidden rounded-xl border bg-muted">
        <PropertyImage path={null} alt="" sizes="100vw" />
        <p className="absolute bottom-4 left-4 rounded-full bg-card px-3.5 py-1.5 text-sm font-semibold">No photos yet</p>
      </div>
    );
  }

  const show = (i: number, event: React.MouseEvent<HTMLElement>) => {
    opener.current = event.currentTarget;
    setIndex(i);
    setOpen(true);
  };
  const side = photos.slice(1, 5);

  return (
    <>
      <div
        className={cn(
          "relative grid gap-2 overflow-hidden rounded-3xl",
          side.length === 1 && "md:grid-cols-2",
          side.length >= 2 && "md:grid-cols-4 md:grid-rows-2",
        )}
      >
        <PhotoButton
          photo={photos[0]}
          label={`View photos of ${name}`}
          alt={`${name}, photo 1`}
          sizes="(min-width: 768px) 50vw, 100vw"
          priority
          onClick={(e) => show(0, e)}
          className={cn("aspect-[4/3] md:aspect-auto md:min-h-[26rem]", side.length >= 2 && "md:col-span-2 md:row-span-2")}
        />
        {side.map((photo, i) => (
          <PhotoButton
            key={photo.id}
            photo={photo}
            label={`View photo ${i + 2}`}
            alt={`${name}, photo ${i + 2}`}
            sizes="25vw"
            onClick={(e) => show(i + 1, e)}
            className={cn(
              "hidden md:block",
              side.length === 2 && "md:row-span-2",
              side.length === 3 && i === 2 && "md:col-span-2",
              side.length === 1 && "md:min-h-[26rem]",
            )}
          />
        ))}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => show(0, e)}
            className="absolute right-3 bottom-3 flex h-10 items-center gap-2 rounded-full border border-white/35 bg-black/55 px-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] transition-colors hover:bg-black/65 focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:outline-none supports-[backdrop-filter]:bg-black/35 supports-[backdrop-filter]:backdrop-blur-xl supports-[backdrop-filter]:backdrop-saturate-150"
          >
            <ImagesIcon className="size-[1.125rem]" aria-hidden /> All {photos.length} photos
          </button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
          className="max-w-[min(64rem,calc(100vw-2rem))] gap-3 p-3 sm:max-w-[min(64rem,calc(100vw-2rem))]"
        >
          <DialogTitle className="px-1 text-base">
            Photo {index + 1} of {photos.length}
          </DialogTitle>
          <PhotoCarousel photos={photos} name={name} index={index} onIndexChange={setIndex} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function PhotoButton({
  photo,
  label,
  alt,
  sizes,
  priority,
  onClick,
  className,
}: {
  photo: Photo;
  label: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  onClick: (e: React.MouseEvent<HTMLElement>) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "group relative overflow-hidden bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset",
        className,
      )}
    >
      <PropertyImage
        path={photo.storage_path}
        alt={alt}
        sizes={sizes}
        priority={priority}
        className="transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
      />
    </button>
  );
}

/**
 * Swipeable photo strip (native scroll snapping, so phones swipe naturally).
 * Each photo fills the same frame; arrows sit on the photo's sides and the
 * dot of the photo on screen is filled.
 */
function PhotoCarousel({
  photos,
  name,
  index,
  onIndexChange,
}: {
  photos: Photo[];
  name: string;
  index: number;
  onIndexChange: (i: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const many = photos.length > 1;

  // Jump (without animation) to the photo that was clicked when the viewer opens.
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "instant" });
    // Only on open; later changes come from scrolling or goTo().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + photos.length) % photos.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "instant" : "smooth" });
    onIndexChange(next);
  };

  return (
    <div
      className="space-y-3"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") goTo(index + 1);
        if (e.key === "ArrowLeft") goTo(index - 1);
      }}
    >
      <div className="relative">
        <div
          ref={track}
          role="region"
          aria-label="Photos, swipe or use the arrow keys"
          tabIndex={0}
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== index && i >= 0 && i < photos.length) onIndexChange(i);
          }}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => (
            <div
              key={photo.id}
              className="relative aspect-[4/3] max-h-[68svh] w-full shrink-0 snap-center snap-always bg-muted"
              aria-hidden={i !== index}
            >
              <PropertyImage path={photo.storage_path} alt={`${name}, photo ${i + 1}`} sizes="(min-width: 1024px) 64rem, 100vw" />
            </div>
          ))}
        </div>
        {many && (
          <>
            <CarouselArrow side="left" onClick={() => goTo(index - 1)} />
            <CarouselArrow side="right" onClick={() => goTo(index + 1)} />
          </>
        )}
      </div>
      {many && (
        <ul className="flex flex-wrap justify-center gap-0.5" aria-label="Choose a photo">
          {photos.map((photo, i) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className="group flex size-7 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "block size-2.5 rounded-full border-[1.5px] border-primary transition-colors",
                    i === index ? "bg-primary" : "bg-transparent group-hover:bg-primary/30",
                  )}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CarouselArrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? CaretLeftIcon : CaretRightIcon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={cn(
        "absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-[0_2px_10px_rgb(0_0_0/0.18)] transition-colors hover:bg-white focus-visible:ring-3 focus-visible:ring-white/80 focus-visible:outline-none",
        side === "left" ? "left-3" : "right-3",
      )}
    >
      <Icon className="size-5" weight="bold" aria-hidden />
    </button>
  );
}
