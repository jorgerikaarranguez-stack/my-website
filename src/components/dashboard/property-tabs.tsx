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
    <nav aria-label="Property sections" className="mb-8 flex w-fit max-w-full gap-1 overflow-x-auto rounded-[0.7rem] border bg-muted p-1">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              active ? "bg-card text-foreground shadow-[0_1px_2px_rgb(22_33_27/0.12)]" : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
