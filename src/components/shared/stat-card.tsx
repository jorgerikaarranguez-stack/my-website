import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number | string;
  icon: Icon;
  hint?: string;
  href?: string;
  /** "attention" colours the hint amber with a dot: the number needs action (new inquiries, pending approvals). */
  tone?: "default" | "attention" | (string & {});
};

/**
 * One cell of a StatGroup: label with its icon, a big number and an optional hint.
 * Cells share one bordered panel instead of each being its own card.
 */
export function StatCard({ label, value, icon: IconComponent, hint, href, tone = "default" }: StatCardProps) {
  const attention = tone === "attention";
  const content = (
    <>
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <IconComponent className="size-5 shrink-0" aria-hidden />
        <span className={cn(href && "underline-offset-4 group-hover:text-foreground group-hover:underline")}>{label}</span>
      </p>
      <p className="mt-3 text-[2.25rem] leading-none font-bold tracking-[-0.02em] tabular-nums">{value}</p>
      {hint && (
        <p className={cn("mt-2 flex items-center gap-1.5 text-sm", attention ? "font-medium text-warning" : "text-muted-foreground")}>
          {attention && <span aria-hidden className="size-2 rounded-full bg-current" />}
          {hint}
        </p>
      )}
    </>
  );

  const className = "group block min-w-0 flex-1 bg-card p-5";
  return href ? (
    <Link
      href={href}
      className={cn(
        className,
        "transition-colors duration-150 hover:bg-muted/60 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

/** Bordered panel holding StatCards side by side, split by hairlines; rows always fill their width. */
export function StatGroup({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div
      aria-label={label}
      role={label ? "group" : undefined}
      className={cn(
        "flex flex-wrap gap-px overflow-hidden rounded-xl border bg-border [&>*]:basis-40",
        className,
      )}
    >
      {children}
    </div>
  );
}
