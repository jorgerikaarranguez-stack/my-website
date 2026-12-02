import { HouseLineIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  /** Light text for dark backgrounds (e.g. dashboard sidebar). */
  inverted?: boolean;
  href?: string;
};

export function Logo({ className, inverted = false, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-heading text-[1.375rem] font-bold tracking-[-0.02em] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        inverted ? "text-sidebar-foreground" : "text-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-8 items-center justify-center rounded-lg",
          inverted ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-primary text-primary-foreground",
        )}
      >
        <HouseLineIcon weight="fill" className="size-5" />
      </span>
      Abodee
    </Link>
  );
}
