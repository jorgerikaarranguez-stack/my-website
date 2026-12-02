"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export function PropertyTabs({ propertyId, counts }: { propertyId: string; counts: { photos: number } }) {
  const pathname = usePathname();
  const base = `/dashboard/properties/${propertyId}`;
  const tabs = [
    { href: base, label: "Details" },
    { href: `${base}/rooms`, label: "Rooms" },
    { href: `${base}/photos`, label: `Photos (${counts.photos})` },
  ];

  return (
    <nav aria-label="Property sections" className="mb-8 flex gap-1 overflow-x-auto border-b">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap",
              active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
