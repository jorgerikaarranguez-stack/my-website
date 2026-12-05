"use client";

import {
  BuildingsIcon,
  ChatCircleTextIcon,
  FlagIcon,
  HouseIcon,
  ListChecksIcon,
  MegaphoneIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  UsersIcon,
  UsersThreeIcon,
  type Icon,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

/**
 * Icons are referenced by name so server layouts can pass plain data
 * (component functions can't be passed from Server to Client Components).
 */
const icons = {
  house: HouseIcon,
  shield: ShieldCheckIcon,
  buildings: BuildingsIcon,
  chat: ChatCircleTextIcon,
  users: UsersIcon,
  receipt: ReceiptIcon,
  user: UserCircleIcon,
  landlords: UsersThreeIcon,
  flag: FlagIcon,
  megaphone: MegaphoneIcon,
  checks: ListChecksIcon,
} satisfies Record<string, Icon>;

export type NavItem = {
  href: string;
  label: string;
  icon: keyof typeof icons;
  /** Highlight only on an exact match (used for overview pages). */
  exact?: boolean;
  /** Shorter name for the phone menu bar, where space is tight. */
  short?: string;
  /** Optional count shown next to the label (sidebar) and on the icon (phone bar), e.g. new inquiries. */
  badge?: React.ReactNode;
  badgeDot?: React.ReactNode;
};

/**
 * The current URL is only known per request, so the active-link highlight sits
 * inside <Suspense>; the fallback renders the same links without a highlight.
 */
export function SidebarNav({ items }: { items: NavItem[] }) {
  return (
    <Suspense fallback={<NavList items={items} pathname={null} />}>
      <ActiveNavList items={items} />
    </Suspense>
  );
}

function ActiveNavList({ items }: { items: NavItem[] }) {
  return <NavList items={items} pathname={usePathname()} />;
}

function NavList({ items, pathname }: { items: NavItem[]; pathname: string | null }) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname !== null && (item.exact ? pathname === item.href : pathname.startsWith(item.href));
        const IconComponent = icons[item.icon];
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-12 items-center gap-3 rounded-full px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none",
                active
                  ? "text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
              )}
            >
              {/* The highlight slides from the old page's link to the new one. */}
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-sidebar-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
              <IconComponent weight={active ? "fill" : "regular"} className="relative size-[1.375rem] shrink-0" aria-hidden />
              <span className="relative">{item.label}</span>
              {item.badge}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Phones: a floating dark bar at the bottom (like a mobile app). Icons only,
 * except the current page, which shows its name in a light pill.
 */
export function MobileTabBar({ items, label }: { items: NavItem[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-3 bottom-3 z-40 rounded-full bg-sidebar/95 p-1.5 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.45)] supports-[backdrop-filter]:bg-sidebar/90 supports-[backdrop-filter]:backdrop-blur lg:hidden"
    >
      <Suspense fallback={<TabList items={items} pathname={null} />}>
        <ActiveTabList items={items} />
      </Suspense>
    </nav>
  );
}

function ActiveTabList({ items }: { items: NavItem[] }) {
  return <TabList items={items} pathname={usePathname()} />;
}

function TabList({ items, pathname }: { items: NavItem[]; pathname: string | null }) {
  const compact = items.length > 6;
  return (
    <ul className="flex items-center justify-between gap-0.5">
      {items.map((item) => {
        const active = pathname !== null && (item.exact ? pathname === item.href : pathname.startsWith(item.href));
        const IconComponent = icons[item.icon];
        return (
          <li key={item.href} className={active ? "min-w-0" : "shrink-0"}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              className={cn(
                "relative flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/60 focus-visible:outline-none",
                active
                  ? cn(
                      "text-sidebar-primary-foreground",
                      // The page name only shows when it fits: never with 7+ items, and not on very small phones.
                      compact ? "w-11 max-[379px]:w-10" : "px-3.5 max-[379px]:w-11 max-[379px]:px-0",
                    )
                  : cn("w-11 text-sidebar-foreground/80 hover:text-sidebar-foreground", compact && "max-[379px]:w-10"),
              )}
            >
              {active && (
                <motion.span
                  layoutId="tabbar-active"
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-sidebar-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
              <span className="relative">
                <IconComponent weight={active ? "fill" : "regular"} className="size-[1.375rem] shrink-0" aria-hidden />
                {item.badgeDot}
              </span>
              {active && (
                <span className={cn("relative truncate text-[0.8125rem]", compact ? "sr-only" : "max-[379px]:sr-only")}>
                  {item.short ?? item.label}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
