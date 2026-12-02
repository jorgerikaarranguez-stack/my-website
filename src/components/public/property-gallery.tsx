"use client";

import { CaretLeftIcon, CaretRightIcon, ImagesIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";

import { PropertyImage } from "@/components/public/property-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Photo = { id: string; storage_path: string };

/** Main photo + thumbnails, with a full-screen viewer. */
export function PropertyGallery({ photos, name }: { photos: Photo[]; name: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  // The gallery opens the viewer from its own buttons (not a DialogTrigger), so
  // remember which one was used and return keyboard focus there on close.
  const opener = useRef<HTMLElement | null>(null);

  if (!photos.length) {
    return (
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl border">
        <PropertyImage path={null} alt="" sizes="100vw" />
      </div>
    );
  }

  const show = (i: number, event: React.MouseEvent<HTMLElement>) => {
    opener.current = event.currentTarget;
    setIndex(i);
    setOpen(true);
  };
  const step = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);
  const thumbs = photos.slice(1, 3);

  return (
    <>
      <div className={cn("grid gap-2", thumbs.length && "md:grid-cols-[2fr_1fr]")}>
        <button
          type="button"
          onClick={(e) => show(0, e)}
          className="relative aspect-[4/3] overflow-hidden rounded-xl border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:aspect-auto md:min-h-[24rem]"
          aria-label={`View photos of ${name}`}
        >
          <PropertyImage path={photos[0].storage_path} alt={`${name} — photo 1`} sizes="(min-width: 768px) 66vw, 100vw" priority />
        </button>
        {thumbs.length > 0 && (
          <div className="hidden grid-rows-2 gap-2 md:grid">
            {thumbs.map((photo, i) => (
              <button
                key={photo.id}
                type="button"
                onClick={(e) => show(i + 1, e)}
                className="relative overflow-hidden rounded-xl border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                aria-label={`View photo ${i + 2}`}
              >
                <PropertyImage path={photo.storage_path} alt={`${name} — photo ${i + 2}`} sizes="33vw" />
              </button>
            ))}
          </div>
        )}
      </div>
      {photos.length > 1 && (
        <Button variant="outline" className="mt-3 h-9" onClick={(e) => show(0, e)}>
          <ImagesIcon /> See all {photos.length} images
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
          className="max-w-[min(64rem,calc(100vw-2rem))] gap-3 p-3 sm:max-w-[min(64rem,calc(100vw-2rem))]">
          <DialogTitle className="px-1 text-base">
            {name} · {index + 1} / {photos.length}
          </DialogTitle>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted">
            <PropertyImage
              path={photos[index].storage_path}
              alt={`${name} — photo ${index + 1}`}
              sizes="100vw"
              className="object-contain"
            />
          </div>
          {photos.length > 1 && (
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => step(-1)} aria-label="Previous photo">
                <CaretLeftIcon /> Previous
              </Button>
              <Button variant="outline" onClick={() => step(1)} aria-label="Next photo">
                Next <CaretRightIcon />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
