import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Logo } from "@/components/shared/logo";
import { LogoutButton } from "@/components/shared/logout-button";
import { MobileTabBar, SidebarNav, type NavItem } from "@/components/shared/sidebar-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth";
import { avatarUrl } from "@/lib/photos";

type AppShellProps = {
  areaLabel: string;
  homeHref: string;
  nav: NavItem[];
  children: React.ReactNode;
};

/**
 * Shared layout for the landlord and admin dashboards (app-style, from the
 * owner's references): a floating deep-pine sidebar on computers; on phones a
 * slim top bar and a floating menu bar at the bottom. Anything that reads the
 * session streams in behind <Suspense>.
 */
export function AppShell({ areaLabel, homeHref, nav, children }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background [--background:#f5f0e6] lg:flex-row lg:gap-2 lg:p-3">
      <aside className="flex shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:sticky lg:top-3 lg:h-[calc(100svh-1.5rem)] lg:w-72 lg:rounded-[1.75rem]">
        <div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-6 lg:pt-7 lg:pb-6">
          <Logo inverted href={homeHref} className="text-xl" />
          <span className="rounded-full bg-sidebar-accent px-3 py-1 text-xs font-semibold text-sidebar-primary">
            {areaLabel}
          </span>
        </div>

        <nav aria-label={`${areaLabel} navigation`} className="hidden px-3 lg:block lg:flex-1 lg:overflow-y-auto">
          <SidebarNav items={nav} />
        </nav>

        <div className="hidden space-y-1 p-3 lg:block">
          <Suspense fallback={<Skeleton className="mb-2 h-16 rounded-3xl bg-sidebar-accent" />}>
            <SidebarUser />
          </Suspense>
          <Link
            href="/"
            className="flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none"
          >
            <ArrowSquareOutIcon className="size-5" />
            View public site
          </Link>
          <LogoutButton className="h-11 rounded-full px-4 py-0 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground" />
        </div>
      </aside>

      <MobileTabBar items={nav} label={`${areaLabel} navigation`} />

      <main
        id="main-content"
        tabIndex={-1}
        className="relative flex-1 px-4 pt-6 pb-28 outline-none sm:px-6 lg:px-8 lg:py-8"
      >
        {/* A soft olive glow behind the top of every dashboard page. Decorative only. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgb(83_100_55/0.16),transparent)]"
        />
        <div className="relative mx-auto w-full max-w-6xl">
          {children}
          {/* Phones: account actions at the bottom of the page */}
          <div className="mt-10 flex flex-wrap gap-2 border-t pt-4 lg:hidden">
            <Link
              href="/"
              className="flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ArrowSquareOutIcon className="size-5" /> View public site
            </Link>
            <LogoutButton className="h-11 w-auto rounded-full px-4 py-0 text-muted-foreground hover:bg-muted hover:text-foreground" />
          </div>
        </div>
      </main>
    </div>
  );
}

async function SidebarUser() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="mb-2 flex items-center gap-3 rounded-3xl bg-sidebar-accent/70 p-2.5 pr-3">
      <InitialsAvatar name={user.fullName} src={avatarUrl(user.avatarPath)} className="size-11" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{user.fullName}</p>
        <p className="truncate text-xs text-sidebar-foreground/75">{user.email}</p>
      </div>
    </div>
  );
}
