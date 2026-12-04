"use client";

import { CaretLeftIcon, CaretRightIcon, ImagesIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";

import { PropertyImage } from "@/components/public/property-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { isIllustration } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Photo = { id: string; storage_path: string };

/**
 * Photo-first gallery: one large photo with up to four beside it, and a
 * full-screen viewer (arrow keys, thumbnails, a short crossfade).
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
  const step = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);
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
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
          className="max-w-[min(64rem,calc(100vw-2rem))] gap-3 p-3 sm:max-w-[min(64rem,calc(100vw-2rem))]"
        >
          <DialogTitle className="px-1 text-base">
            Photo {index + 1} of {photos.length}
          </DialogTitle>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
            <AnimatePresence initial={false}>
              <motion.div
                key={photos[index].id}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <PropertyImage
                  path={photos[index].storage_path}
                  alt={`${name}, photo ${index + 1}`}
                  sizes="100vw"
                  className="object-contain"
                />
              </motion.div>
            </AnimatePresence>
          </div>
          {photos.length > 1 && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => step(-1)} aria-label="Previous photo">
                <CaretLeftIcon />
              </Button>
              <ul className="flex flex-1 gap-2 overflow-x-auto py-1">
                {photos.map((photo, i) => (
                  <li key={photo.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-label={`Show photo ${i + 1}`}
                      aria-current={i === index ? "true" : undefined}
                      className={cn(
                        "relative block h-14 w-20 overflow-hidden rounded-xl ring-offset-2 transition-opacity focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                        i === index ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100",
                      )}
                    >
                      <PropertyImage path={photo.storage_path} alt="" sizes="80px" />
                    </button>
                  </li>
                ))}
              </ul>
              <Button variant="outline" size="icon" onClick={() => step(1)} aria-label="Next photo">
                <CaretRightIcon />
              </Button>
            </div>
          )}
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
