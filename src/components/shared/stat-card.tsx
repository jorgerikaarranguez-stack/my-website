import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";

type StatCardProps = {
  label: string;
  value: number | string;
  icon: Icon;
  hint?: string;
  href?: string;
};

/** Summary number for dashboard overviews. */
export function StatCard({ label, value, icon: IconComponent, hint, href }: StatCardProps) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-md bg-brand-muted">
          <IconComponent className="size-5 text-brand" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );

  const className = "block rounded-lg border bg-card p-5";
  return href ? (
    <Link href={href} className={`${className} transition-colors hover:border-primary/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
