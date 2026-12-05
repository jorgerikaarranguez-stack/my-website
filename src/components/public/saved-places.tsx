"use client";

import { HeartIcon, MapPinIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";

import { PropertyImage } from "@/components/public/property-image";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { removeSaved, useSavedPlaces } from "@/lib/saved-places";
import { cn } from "@/lib/utils";

/** "Saved" button in the header: opens the list of places saved with the heart. */
export function SavedPlaces({ className }: { className?: string }) {
  const saved = useSavedPlaces();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className={cn(
            "relative flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            className,
          )}
        >
          <HeartIcon
            weight={saved.length ? "fill" : "regular"}
            className={cn("size-5", saved.length && "text-[#C2410C]")}
            aria-hidden
          />
          <span className="sr-only sm:not-sr-only">Saved</span>
          {saved.length > 0 && (
            <span className="rounded-full bg-foreground px-1.5 text-xs font-semibold text-background tabular-nums">
              {saved.length}
              <span className="sr-only"> places</span>
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-[22rem] max-w-[100vw] bg-background"
      >
        <SheetHeader>
          <SheetTitle className="text-xl">Saved places</SheetTitle>
          <SheetDescription>
            Saved on this device only. Tap the heart on any listing to add it
            here.
          </SheetDescription>
        </SheetHeader>
        {saved.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center text-muted-foreground">
            <span className="flex size-14 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
              <HeartIcon className="size-7" aria-hidden />
            </span>
            <p>No saved places yet.</p>
            <Link
              href="/properties"
              onClick={() => setOpen(false)}
              className="font-semibold text-foreground underline underline-offset-4"
            >
              Browse listings
            </Link>
          </div>
        ) : (
          <ul className="space-y-2 overflow-y-auto px-4 pb-6">
            {saved.map((p) => (
              <li
                key={p.slug}
                className="relative flex items-center gap-3 rounded-2xl bg-card p-2 shadow-card"
              >
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <PropertyImage path={p.photo} alt="" sizes="64px" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/properties/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className="block truncate font-semibold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none after:focus-visible:ring-3 after:focus-visible:ring-ring/50"
                  >
                    {p.name}
                  </Link>
                  <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                    <MapPinIcon className="shrink-0" aria-hidden /> {p.barangay}
                  </p>
                  <p className="text-sm font-medium">{p.price}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeSaved(p.slug)}
                  aria-label={`Remove ${p.name} from Saved`}
                  className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <XIcon className="size-5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
}
