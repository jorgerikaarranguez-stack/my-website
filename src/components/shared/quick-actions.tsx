import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Row of shortcut tiles (icon + label), like an app's category row. The first one is highlighted. */
export function QuickActions({ actions, label }: { label: string; actions: { href: string; label: string; icon: Icon }[] }) {
  return (
    <nav aria-label={label}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {actions.map(({ href, label: text, icon: IconComponent }, i) => (
          <li key={href}>
            <Link
              href={href}
              className={cn(
                "group flex h-full items-center gap-3 rounded-3xl border p-3 pr-4 font-semibold transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:flex-col sm:items-start sm:gap-4 sm:p-4",
                i === 0
                  ? "border-sidebar bg-sidebar text-sidebar-foreground"
                  : "border-border/70 bg-card shadow-card hover:bg-card",
              )}
            >
              <span
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full",
                  i === 0 ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-muted text-foreground",
                )}
              >
                <IconComponent className="size-[1.375rem]" aria-hidden />
              </span>
              <span className="leading-snug">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
