import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number | string;
  icon: Icon;
  hint?: string;
  href?: string;
  /** "attention" turns the tile amber: the number needs action (new inquiries, pending approvals). */
  tone?: "default" | "attention" | (string & {});
};

/** A fact tile: icon in a soft circle, a big number, its label and an optional hint. */
export function StatCard({ label, value, icon: IconComponent, hint, href, tone = "default" }: StatCardProps) {
  const attention = tone === "attention";
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "flex size-11 items-center justify-center rounded-full",
            attention ? "bg-warning-muted text-warning" : "bg-olive-muted text-olive-strong",
          )}
        >
          <IconComponent className="size-[1.375rem]" aria-hidden />
        </span>
        {href && (
          <span
            aria-hidden
            className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background"
          >
            <ArrowUpRightIcon className="size-4" />
          </span>
        )}
      </div>
      <p className="mt-5 text-[2rem] leading-none font-bold tracking-[-0.02em] tabular-nums">{value}</p>
      <p className="mt-2 font-medium">{label}</p>
      {hint && (
        <p className={cn("mt-0.5 text-sm", attention ? "font-medium text-warning" : "text-muted-foreground")}>{hint}</p>
      )}
    </>
  );

  const className = "group surface block h-full p-5";
  return href ? (
    <Link
      href={href}
      className={cn(
        className,
        "transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

/** Grid of StatCard tiles. Pass column classes to change the layout. */
export function StatGroup({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div
      aria-label={label}
      role={label ? "group" : undefined}
      className={cn("grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5", className)}
    >
      {children}
    </div>
  );
}
