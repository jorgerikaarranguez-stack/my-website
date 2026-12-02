import { Suspense } from "react";

import { AppShell } from "@/components/shared/app-shell";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { RoleGuard } from "@/components/shared/role-guard";
import type { NavItem } from "@/components/shared/sidebar-nav";

// Navigation grows in Phase 6 as each admin page is built.
const nav: NavItem[] = [{ href: "/admin", label: "Overview", icon: "shield", exact: true }];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell areaLabel="Administrator" homeHref="/admin" nav={nav}>
      <Suspense fallback={<PageSkeleton />}>
        <RoleGuard role="admin">{children}</RoleGuard>
      </Suspense>
    </AppShell>
  );
}
