import {
  BuildingsIcon,
  ChecksIcon,
  MegaphoneIcon,
  CheckCircleIcon,
  FlagIcon,
  HourglassIcon,
  UsersThreeIcon,
  XCircleIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { DashboardGreeting } from "@/components/shared/dashboard-greeting";
import { QuickActions } from "@/components/shared/quick-actions";
import { StatCard, StatGroup } from "@/components/shared/stat-card";
import { getCurrentUser } from "@/lib/auth";
import { avatarUrl } from "@/lib/photos";
import { getAdminOverview } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  const [{ stats }, user] = await Promise.all([getAdminOverview(), getCurrentUser()]);

  return (
    <div className="space-y-8">
      <DashboardGreeting
        name={user?.fullName ?? "Admin"}
        avatarUrl={avatarUrl(user?.avatarPath)}
        title="Platform overview"
        description="Everything happening on Abodee at a glance."
      />

      <QuickActions
        label="Shortcuts"
        actions={[
          { href: "/admin/approvals", label: "Review listings", icon: ChecksIcon },
          { href: "/admin/reports?status=open", label: "Open reports", icon: FlagIcon },
          { href: "/admin/landlords", label: "Landlords", icon: UsersThreeIcon },
          { href: "/admin/announcements", label: "Announcements", icon: MegaphoneIcon },
        ]}
      />

      <section aria-label="Summary">
        <StatGroup className="md:grid-cols-3 xl:grid-cols-3">
        <StatCard
          label="Landlords"
          value={stats.landlords}
          icon={UsersThreeIcon}
          hint={stats.suspendedLandlords ? `${stats.suspendedLandlords} suspended` : "All active"}
          href="/admin/landlords"
        />
        <StatCard label="Properties" value={stats.properties} icon={BuildingsIcon} hint="Excluding archived" href="/admin/properties" />
        <StatCard label="Published listings" value={stats.published} icon={CheckCircleIcon} href="/admin/properties?status=published" />
        <StatCard
          label="Pending approvals"
          value={stats.pending}
          icon={HourglassIcon}
          tone={stats.pending ? "attention" : "default"}
          hint={stats.pending ? "Waiting for your review" : "Queue is empty"}
          href="/admin/approvals"
        />
        <StatCard
          label="Rejected / suspended"
          value={`${stats.rejected} / ${stats.suspended}`}
          icon={XCircleIcon}
          href="/admin/properties?status=rejected"
        />
        <StatCard
          label="Open reports"
          value={stats.openReports}
          icon={FlagIcon}
          tone={stats.openReports ? "attention" : "default"}
          hint={stats.openReports ? "Need attention" : "Nothing to review"}
          href="/admin/reports?status=open"
        />
        </StatGroup>
      </section>
    </div>
  );
}
