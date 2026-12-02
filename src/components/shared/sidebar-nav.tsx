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
    <ul className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0 lg:pb-0">
      {items.map((item) => {
        const active = pathname !== null && (item.exact ? pathname === item.href : pathname.startsWith(item.href));
        const IconComponent = icons[item.icon];
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none lg:h-12 lg:gap-3 lg:rounded-xl lg:px-3 lg:text-[0.9375rem]",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
              )}
            >
              <IconComponent weight={active ? "fill" : "regular"} className="size-5 shrink-0 lg:size-6" aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
