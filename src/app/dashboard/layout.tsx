import { Suspense } from "react";

import { AppShell } from "@/components/shared/app-shell";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { RoleGuard } from "@/components/shared/role-guard";
import type { NavItem } from "@/components/shared/sidebar-nav";

// Navigation grows in Phase 5 as each landlord page is built.
const nav: NavItem[] = [{ href: "/dashboard", label: "Overview", icon: "house", exact: true }];

export default function LandlordLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <AppShell areaLabel="Landlord" homeHref="/dashboard" nav={nav}>
      <Suspense fallback={<PageSkeleton />}>
        <RoleGuard role="landlord">{children}</RoleGuard>
      </Suspense>
    </AppShell>
  );
}
