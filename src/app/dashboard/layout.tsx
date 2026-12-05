import { Suspense } from "react";

import { NewInquiryBadge } from "@/components/dashboard/new-inquiry-badge";
import { AppShell } from "@/components/shared/app-shell";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { RoleGuard } from "@/components/shared/role-guard";
import type { NavItem } from "@/components/shared/sidebar-nav";

const nav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "house", exact: true, short: "Home" },
  { href: "/dashboard/properties", label: "My properties", icon: "buildings", short: "Properties" },
  {
    href: "/dashboard/inquiries",
    label: "Inquiries",
    icon: "chat",
    // Streams in separately so the menu never waits for the count.
    badge: (
      <Suspense fallback={null}>
        <NewInquiryBadge />
      </Suspense>
    ),
    badgeDot: (
      <Suspense fallback={null}>
        <NewInquiryBadge dot />
      </Suspense>
    ),
  },
  { href: "/dashboard/occupants", label: "Occupants", icon: "users" },
  { href: "/dashboard/payments", label: "Payments", icon: "receipt" },
  { href: "/dashboard/profile", label: "Profile", icon: "user" },
];

export default function LandlordLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <AppShell areaLabel="Landlord" homeHref="/dashboard" nav={nav}>
      <Suspense fallback={<PageSkeleton />}>
        <RoleGuard role="landlord">{children}</RoleGuard>
      </Suspense>
    </AppShell>
  );
}
