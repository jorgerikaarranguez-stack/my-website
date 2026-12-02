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
 * Shared layout for the landlord and admin dashboards: Forest Floor sidebar on
 * desktop, a top bar on mobile. The shell itself is static; anything that reads
 * the session streams in behind <Suspense>.
 */
export function AppShell({ areaLabel, homeHref, nav, children }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <aside className="flex shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-svh lg:w-64">
        <div className="flex items-center justify-between gap-4 px-4 py-4 lg:block lg:px-5 lg:py-6">
          <div>
            <Logo inverted href={homeHref} className="text-xl" />
            <p className="mt-1 hidden text-xs tracking-wide text-sidebar-primary uppercase lg:block">{areaLabel}</p>
          </div>
        </div>

        <nav aria-label={`${areaLabel} navigation`} className="px-3 pb-3 lg:flex-1 lg:pb-0">
          <SidebarNav items={nav} />
        </nav>

        <div className="hidden space-y-1 border-t border-sidebar-border p-3 lg:block">
          <Suspense fallback={<Skeleton className="mx-3 my-2 h-9 bg-sidebar-accent" />}>
            <SidebarUser />
          </Suspense>
          <Link
            href="/"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <ArrowSquareOutIcon className="size-5" />
            View public site
          </Link>
          <LogoutButton className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground" />
        </div>
      </aside>

      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-10">
        {children}
        {/* Mobile: account actions at the bottom of the page */}
        <div className="mt-10 border-t pt-4 lg:hidden">
          <LogoutButton className="text-muted-foreground hover:bg-accent hover:text-foreground" />
        </div>
      </main>
    </div>
  );
}

async function SidebarUser() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="px-3 py-2">
      <p className="truncate text-sm font-medium">{user.fullName}</p>
      <p className="truncate text-xs text-sidebar-foreground/70">{user.email}</p>
    </div>
  );
}
