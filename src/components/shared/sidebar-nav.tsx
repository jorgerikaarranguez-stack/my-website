"use client";

import {
  BuildingsIcon,
  ChatCircleTextIcon,
  FlagIcon,
  HouseIcon,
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
} satisfies Record<string, Icon>;

export type NavItem = {
  href: string;
  label: string;
  icon: keyof typeof icons;
  /** Highlight only on an exact match (used for overview pages). */
  exact?: boolean;
};

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <ul className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const IconComponent = icons[item.icon];
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none",
                active
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
              )}
            >
              <IconComponent weight={active ? "fill" : "regular"} className="size-5" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
