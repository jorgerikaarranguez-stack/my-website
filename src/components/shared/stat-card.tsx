import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type Tone = "olive" | "brown" | "clay" | "info" | "attention";

type StatCardProps = {
  label: string;
  value: number | string;
  icon: Icon;
  hint?: string;
  href?: string;
  /** Colour of the icon tile. "attention" (amber) is for numbers that need action, like new inquiries. */
  tone?: Tone;
};

const TONES: Record<Tone, string> = {
  olive: "bg-olive-muted text-olive-strong",
  brown: "bg-brand-muted text-primary",
  clay: "bg-brand-muted text-brand",
  info: "bg-info-muted text-info",
  attention: "bg-warning-muted text-warning",
};

/** Summary number for dashboard overviews: icon tile, big number, label, and an optional hint. */
export function StatCard({ label, value, icon: IconComponent, hint, href, tone = "olive" }: StatCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-12 items-center justify-center rounded-xl", TONES[tone])}>
          <IconComponent weight="duotone" className="size-6" aria-hidden />
        </span>
        {href && (
          <ArrowUpRightIcon
            aria-hidden
            className="size-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground motion-reduce:transition-none"
          />
        )}
      </div>
      <p className="mt-5 text-[2.25rem] leading-none font-bold tracking-[-0.02em] tabular-nums">{value}</p>
      <p className="mt-2 font-medium">{label}</p>
      {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
    </>
  );

  const className = "group block h-full rounded-2xl border bg-card p-5 shadow-card";
  return href ? (
    <Link
      href={href}
      className={cn(
        className,
        "transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-input hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
