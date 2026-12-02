import { ChatCircleTextIcon, EnvelopeSimpleIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { InquiryStatusSelect } from "@/components/dashboard/inquiry-status-select";
import { ViewTabs } from "@/components/dashboard/view-tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, statusLabel } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/format";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/validations/landlord";
import { getMyInquiries } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage({ searchParams }: PageProps<"/dashboard/inquiries">) {
  const { status: raw } = await searchParams;
  const status = INQUIRY_STATUSES.find((s) => s === raw) as InquiryStatus | undefined;
  const inquiries = await getMyInquiries({ status });

  return (
    <div>
      <PageHeader
        title="Inquiries"
        description="Messages from people interested in your listings. Reply by email or phone, then update the status."
      />
      <ViewTabs
        label="Inquiry filters"
        tabs={[
          { label: "All", href: "/dashboard/inquiries", active: !status },
          ...INQUIRY_STATUSES.map((s) => ({
            label: statusLabel("inquiry", s),
            href: `/dashboard/inquiries?status=${s}`,
            active: status === s,
          })),
        ]}
      />

      {!inquiries.length ? (
        <EmptyState
          icon={ChatCircleTextIcon}
          title={status ? `No ${statusLabel("inquiry", status).toLowerCase()} inquiries` : "No inquiries yet"}
          description="When someone sends a message from one of your published listings, it appears here."
        />
      ) : (
        <ul className="space-y-3">
          {inquiries.map((inq) => (
            <li key={inq.id} className="rounded-2xl border bg-card shadow-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{inq.full_name}</p>
                    <StatusBadge kind="inquiry" status={inq.status} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <Link href={`/properties/${inq.properties.slug}`} target="_blank" className="hover:underline">
                      {inq.properties.name}
                    </Link>
                    {inq.rooms?.name && ` · ${inq.rooms.name}`} · {formatDate(inq.created_at)}
                  </p>
                </div>
                <InquiryStatusSelect id={inq.id} status={inq.status} />
              </div>
              <p className="mt-3 whitespace-pre-line text-foreground/90">{inq.message}</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {inq.email && (
                  <a
                    href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: your inquiry about ${inq.properties.name}`)}`}
                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <EnvelopeSimpleIcon /> {inq.email}
                  </a>
                )}
                {inq.phone && (
                  <a href={`tel:${inq.phone}`} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                    <PhoneIcon /> {inq.phone}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
