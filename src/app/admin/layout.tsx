import { Suspense } from "react";

import { AppShell } from "@/components/shared/app-shell";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { RoleGuard } from "@/components/shared/role-guard";
import type { NavItem } from "@/components/shared/sidebar-nav";

const nav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "shield", exact: true, short: "Home" },
  { href: "/admin/approvals", label: "Listing approvals", icon: "checks", short: "Approvals" },
  { href: "/admin/properties", label: "Properties", icon: "buildings" },
  { href: "/admin/landlords", label: "Landlords", icon: "landlords" },
  { href: "/admin/reports", label: "Reports", icon: "flag" },
  { href: "/admin/announcements", label: "Announcements", icon: "megaphone", short: "Notices" },
  { href: "/admin/profile", label: "Profile", icon: "user" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell areaLabel="Administrator" homeHref="/admin" nav={nav}>
      <Suspense fallback={<PageSkeleton />}>
        <RoleGuard role="admin">{children}</RoleGuard>
      </Suspense>
    </AppShell>
  );
}
