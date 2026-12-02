import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { cn } from "@/lib/utils";

type PaginationProps = {
  page: number;
  pageCount: number;
  /** Current query params (without page). */
  params: URLSearchParams;
};

export function Pagination({ page, pageCount, params }: PaginationProps) {
  if (pageCount <= 1) return null;

  const hrefFor = (target: number) => {
    const next = new URLSearchParams(params);
    if (target === 1) next.delete("page");
    else next.set("page", String(target));
    return `/properties${next.size ? `?${next}` : ""}`;
  };

  const linkClass =
    "flex h-11 items-center gap-1 rounded-lg border border-input bg-card px-3.5 text-sm font-semibold hover:border-foreground/60 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={linkClass} rel="prev">
          <CaretLeftIcon /> Previous
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-hidden>
          <CaretLeftIcon /> Previous
        </span>
      )}
      <span className="px-3 text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} className={linkClass} rel="next">
          Next <CaretRightIcon />
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-hidden>
          Next <CaretRightIcon />
        </span>
      )}
    </nav>
  );
}
