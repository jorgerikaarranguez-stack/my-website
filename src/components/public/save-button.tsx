"use client";

import { HeartIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  toggleSaved,
  useSavedPlaces,
  type SavedPlace,
} from "@/lib/saved-places";

/**
 * Heart button to save a place for later (kept in this browser only).
 * `overlay` = round white button on a card photo; otherwise an outline pill.
 */
export function SaveButton({
  place,
  overlay,
  className,
}: {
  place: SavedPlace;
  overlay?: boolean;
  className?: string;
}) {
  const saved = useSavedPlaces().some((p) => p.slug === place.slug);
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const now = toggleSaved(place);
    toast.success(
      now
        ? "Saved. Find it under Saved at the top of the page."
        : "Removed from Saved.",
    );
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={overlay ? `Save ${place.name}` : undefined}
      className={cn(
        "flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        overlay
          ? "size-11 bg-card/95 text-foreground shadow-card hover:bg-card"
          : "h-11 border border-input bg-card px-4 text-sm hover:bg-muted",
        className,
      )}
    >
      <HeartIcon
        weight={saved ? "fill" : "regular"}
        className={cn("size-5", saved && "text-[#C2410C]")}
        aria-hidden
      />
      {!overlay && (saved ? "Saved" : "Save")}
    </button>
  );
}
