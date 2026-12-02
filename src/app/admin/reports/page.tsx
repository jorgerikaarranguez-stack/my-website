import { FlagIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { ReportActions } from "@/components/admin/report-actions";
import { ViewTabs } from "@/components/dashboard/view-tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, statusLabel } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/format";
import { REPORT_REASONS, type ReportReason } from "@/lib/validations/contact";
import { getReports } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Reports" };

const STATUSES = ["open", "reviewed", "resolved", "dismissed"] as const;

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const { status: raw } = await searchParams;
  const status = STATUSES.find((s) => s === raw);
  const reports = await getReports(status);

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Visitors' reports about suspicious or inappropriate listings. Suspend a listing from its review page."
      />
      <ViewTabs
        label="Report filters"
        tabs={[
          { label: "All", href: "/admin/reports", active: !status },
          ...STATUSES.map((s) => ({ label: statusLabel("report", s), href: `/admin/reports?status=${s}`, active: status === s })),
        ]}
      />
      {!reports.length ? (
        <EmptyState icon={FlagIcon} title="No reports here" description="Reports submitted from listing pages appear here." />
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl border bg-card shadow-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{REPORT_REASONS[r.reason as ReportReason] ?? r.reason}</p>
                    <StatusBadge kind="report" status={r.status} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {r.properties ? (
                      <Link href={`/admin/properties/${r.properties.id}`} className="font-medium text-primary hover:underline">
                        {r.properties.name}
                      </Link>
                    ) : (
                      "Deleted listing"
                    )}
                    {r.properties && <> · listing is {statusLabel("property", r.properties.status).toLowerCase()}</>} ·{" "}
                    {formatDate(r.created_at)}
                  </p>
                </div>
                <ReportActions id={r.id} status={r.status} />
              </div>
              <p className="mt-3 whitespace-pre-line text-foreground/90">{r.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {r.reporter_email ? `Reporter: ${r.reporter_email}` : "Anonymous reporter"}
              </p>
              {r.resolution_note && (
                <p className="mt-3 rounded-md bg-muted px-3 py-2 text-sm">
                  <strong>Note:</strong> {r.resolution_note}
                  {r.profiles?.full_name && <span className="text-muted-foreground"> — {r.profiles.full_name}</span>}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
