import {
  BuildingsIcon,
  CheckCircleIcon,
  FlagIcon,
  HourglassIcon,
  UsersThreeIcon,
  XCircleIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { getAdminOverview } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  const { stats } = await getAdminOverview();

  return (
    <div className="space-y-8">
      <PageHeader title="Platform overview" description="Everything happening on Abodee at a glance." />

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Landlords"
          value={stats.landlords}
          icon={UsersThreeIcon}
          tone="brown"
          hint={stats.suspendedLandlords ? `${stats.suspendedLandlords} suspended` : "All active"}
          href="/admin/landlords"
        />
        <StatCard label="Properties" value={stats.properties} icon={BuildingsIcon} tone="clay" hint="Excluding archived" href="/admin/properties" />
        <StatCard label="Published listings" value={stats.published} icon={CheckCircleIcon} href="/admin/properties?status=published" />
        <StatCard
          label="Pending approvals"
          value={stats.pending}
          icon={HourglassIcon}
          tone={stats.pending ? "attention" : "olive"}
          hint={stats.pending ? "Waiting for your review" : "Queue is empty"}
          href="/admin/approvals"
        />
        <StatCard
          label="Rejected / suspended"
          value={`${stats.rejected} / ${stats.suspended}`}
          icon={XCircleIcon}
          tone="info"
          href="/admin/properties?status=rejected"
        />
        <StatCard
          label="Open reports"
          value={stats.openReports}
          icon={FlagIcon}
          tone={stats.openReports ? "attention" : "olive"}
          hint={stats.openReports ? "Need attention" : "Nothing to review"}
          href="/admin/reports?status=open"
        />
      </section>
    </div>
  );
}
