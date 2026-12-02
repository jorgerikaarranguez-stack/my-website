import {
  BuildingsIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  FlagIcon,
  HourglassIcon,
  UsersThreeIcon,
  XCircleIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { formatDate } from "@/lib/format";
import { getAdminOverview } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  const { stats, activity } = await getAdminOverview();

  return (
    <div className="space-y-8">
      <PageHeader title="Platform overview" description="Everything happening on Abodee at a glance." />

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
          hint={stats.openReports ? "Need attention" : "Nothing to review"}
          href="/admin/reports?status=open"
        />
      </section>

      <section className="rounded-lg border bg-card">
        <h2 className="flex items-center gap-2 border-b px-5 py-4 font-semibold">
          <ClockCounterClockwiseIcon className="text-muted-foreground" aria-hidden /> Recent platform activity
        </h2>
        {activity.length ? (
          <ul className="divide-y">
            {activity.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="flex items-center justify-between gap-4 px-5 py-3 text-sm hover:bg-accent/60">
                  <span>{item.text}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(item.at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">No activity yet.</p>
        )}
      </section>
    </div>
  );
}
