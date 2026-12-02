import Link from "next/link";

import { cn } from "@/lib/utils";

/** Underlined tab links that switch a list's filter through the URL. */
export function ViewTabs({ tabs, label }: { label: string; tabs: { label: string; href: string; active: boolean; count?: number }[] }) {
  return (
    <nav aria-label={label} className="-mx-1 mb-6 flex max-w-full gap-2 overflow-x-auto px-1 pb-1">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "flex h-10 shrink-0 items-center gap-2 rounded-full border px-4.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            tab.active ? "border-sidebar bg-sidebar text-sidebar-foreground" : "border-border bg-card text-foreground/80 hover:border-foreground/30 hover:text-foreground",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="rounded-full bg-muted px-2 text-xs tabular-nums text-muted-foreground">{tab.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
