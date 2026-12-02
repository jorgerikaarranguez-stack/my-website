"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

type Props = { propertyId: string; counts: { photos: number } };

/** Highlighting the active tab needs the URL, so it renders inside <Suspense>. */
export function PropertyTabs(props: Props) {
  return (
    <Suspense fallback={<Tabs {...props} pathname={null} />}>
      <ActiveTabs {...props} />
    </Suspense>
  );
}

function ActiveTabs(props: Props) {
  return <Tabs {...props} pathname={usePathname()} />;
}

function Tabs({ propertyId, counts, pathname }: Props & { pathname: string | null }) {
  const base = `/dashboard/properties/${propertyId}`;
  const tabs = [
    { href: base, label: "Details" },
    { href: `${base}/rooms`, label: "Rooms" },
    { href: `${base}/photos`, label: `Photos (${counts.photos})` },
  ];

  return (
    <nav aria-label="Property sections" className="-mx-1 mb-8 flex max-w-full gap-2 overflow-x-auto px-1 pb-1">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center rounded-full border px-4.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              active ? "border-sidebar bg-sidebar text-sidebar-foreground" : "border-border bg-card text-foreground/80 hover:border-foreground/30 hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
