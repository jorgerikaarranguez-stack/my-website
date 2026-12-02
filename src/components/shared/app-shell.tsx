import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/shared/logo";
import { LogoutButton } from "@/components/shared/logout-button";
import { SidebarNav, type NavItem } from "@/components/shared/sidebar-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth";

type AppShellProps = {
  areaLabel: string;
  homeHref: string;
  nav: NavItem[];
  children: React.ReactNode;
};

/**
 * Shared layout for the landlord and admin dashboards: a solid espresso
 * sidebar on desktop; on phones a top bar with the menu as a scrollable row.
 * The shell itself is static; anything that reads the session streams in
 * behind <Suspense>.
 */
export function AppShell({ areaLabel, homeHref, nav, children }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <aside className="z-30 flex shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-svh lg:w-72">
        <div className="flex items-center justify-between gap-4 px-4 pt-3 pb-2 lg:px-6 lg:pt-7 lg:pb-6">
          <Logo inverted href={homeHref} className="text-xl" />
          <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-semibold tracking-wide text-sidebar-primary uppercase">
            {areaLabel}
          </span>
        </div>

        <nav aria-label={`${areaLabel} navigation`} className="px-3 pb-3 lg:flex-1 lg:overflow-y-auto lg:px-4 lg:pb-0">
          <p className="mb-2 hidden px-3 text-xs font-semibold tracking-wide text-sidebar-foreground/65 uppercase lg:block">
            Menu
          </p>
          <SidebarNav items={nav} />
        </nav>

        <div className="hidden space-y-1 border-t border-sidebar-border p-4 lg:block">
          <Suspense fallback={<Skeleton className="mb-2 h-14 rounded-xl bg-sidebar-accent" />}>
            <SidebarUser />
          </Suspense>
          <Link
            href="/"
            className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none"
          >
            <ArrowSquareOutIcon className="size-5" />
            View public site
          </Link>
          <LogoutButton className="h-11 rounded-xl py-0 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground" />
        </div>
      </aside>

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto w-full max-w-6xl">
          {children}
          {/* Mobile: account actions at the bottom of the page */}
          <div className="mt-10 border-t pt-4 lg:hidden">
            <LogoutButton className="h-11 rounded-xl py-0 text-muted-foreground hover:bg-accent hover:text-foreground" />
          </div>
        </div>
      </main>
    </div>
  );
}

async function SidebarUser() {
  const user = await getCurrentUser();
  if (!user) return null;
  const initials = user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <div className="mb-2 flex items-center gap-3 rounded-xl bg-sidebar-accent/60 px-3 py-2.5">
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground"
      >
        {initials || "?"}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{user.fullName}</p>
        <p className="truncate text-xs text-sidebar-foreground/75">{user.email}</p>
      </div>
    </div>
  );
}
