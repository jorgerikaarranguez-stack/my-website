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
import { StatCard, StatGroup } from "@/components/shared/stat-card";
import { getAdminOverview } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  const { stats } = await getAdminOverview();

  return (
    <div className="space-y-8">
      <PageHeader title="Platform overview" description="Everything happening on Abodee at a glance." />

      <section aria-label="Summary">
        <StatGroup className="[&>*]:basis-60">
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
