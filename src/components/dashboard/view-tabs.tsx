import Link from "next/link";

import { cn } from "@/lib/utils";

/** Underlined tab links that switch a list's filter through the URL. */
export function ViewTabs({ tabs, label }: { label: string; tabs: { label: string; href: string; active: boolean; count?: number }[] }) {
  return (
    <nav aria-label={label} className="mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-[0.7rem] border bg-muted p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            tab.active ? "bg-card text-foreground shadow-[0_1px_2px_rgb(22_33_27/0.12)]" : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="rounded-full bg-background px-1.5 text-xs tabular-nums text-muted-foreground">{tab.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
