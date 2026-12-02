"use client";

import { HouseLineIcon } from "@phosphor-icons/react";
import Image from "next/image";

import { isIllustration, photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** Property photo that fills its (relatively positioned) parent, with a neutral placeholder when there is none. Works in server and client components. */
export function PropertyImage({
  path,
  alt,
  sizes,
  className,
  priority,
}: {
  path: string | null | undefined;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (!path) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
        <HouseLineIcon className="size-10" aria-hidden />
        <span className="sr-only">No photo yet</span>
      </div>
    );
  }
  return (
    <Image
      src={photoUrl(path)}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={isIllustration(path)}
      className={cn("object-cover", className)}
    />
  );
}
