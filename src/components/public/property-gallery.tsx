"use client";

import { ImagesIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

import { PropertyImage } from "@/components/public/property-image";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { isIllustration } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Photo = { id: string; storage_path: string };

/**
 * Photo-first gallery: one large photo with up to four beside it, and a
 * viewer: a swipe carousel (swipe, arrow keys, dots below with the current
 * one filled; no arrow buttons, at the owner's request). The viewer fills the
 * whole screen and shows each photo complete (object-contain), in any orientation.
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
        {/* Full-screen viewer: dark background, every photo shown whole (no cropping), any screen or orientation. */}
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
          className="top-0 left-0 flex h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-neutral-950 p-0 text-white ring-0 sm:max-w-none"
        >
          {/* Title and close float over the top edge, so the photo can use the full height. */}
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-6">
            <DialogTitle className="text-base font-semibold text-white">
              Photo {index + 1} of {photos.length}
            </DialogTitle>
            <DialogClose asChild>
              <button
                type="button"
                aria-label="Close photos"
                className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                <XIcon className="size-5" weight="bold" aria-hidden />
              </button>
            </DialogClose>
          </div>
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
 * Each photo is shown whole, as large as the screen allows; the dot of the photo
 * on screen is filled. Turning the phone keeps the same photo in view.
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

  // After a resize or rotation the slide width changes: stay on the same photo.
  useEffect(() => {
    const keep = () => {
      const el = track.current;
      if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "instant" });
    };
    window.addEventListener("resize", keep);
    return () => window.removeEventListener("resize", keep);
  }, [index]);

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
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") goTo(index + 1);
        if (e.key === "ArrowLeft") goTo(index - 1);
      }}
    >
      <div className="relative min-h-0 flex-1">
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
          className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none focus-visible:ring-inset [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => (
            <div
              key={photo.id}
              className="relative h-full w-full shrink-0 snap-center snap-always"
              aria-hidden={i !== index}
            >
              <PropertyImage
                path={photo.storage_path}
                alt={`${name}, photo ${i + 1}`}
                sizes="100vw"
                className="object-contain"
              />
            </div>
          ))}
        </div>
      </div>
      {many && (
        <ul
          className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap justify-center gap-0.5 bg-gradient-to-t from-black/70 to-transparent px-4 pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          aria-label="Choose a photo"
        >
          {photos.map((photo, i) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className="group flex size-7 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "block size-2.5 rounded-full border-[1.5px] border-white transition-colors",
                    i === index ? "bg-white" : "bg-transparent group-hover:bg-white/40",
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
