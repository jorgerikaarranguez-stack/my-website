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
        "inline-flex items-center gap-2 rounded-md font-heading text-2xl font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        inverted ? "text-sidebar-foreground" : "text-foreground",
        className,
      )}
    >
      <HouseLineIcon weight="duotone" className={cn("size-7", inverted ? "text-sidebar-primary" : "text-brand")} />
      Abodee
    </Link>
  );
}
