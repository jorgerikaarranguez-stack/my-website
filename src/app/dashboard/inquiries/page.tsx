import { ChatCircleTextIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { InquiryCard } from "@/components/dashboard/inquiry-card";
import { ViewTabs } from "@/components/dashboard/view-tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { statusLabel } from "@/components/shared/status-badge";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/validations/landlord";
import { getMyInquiries } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage({ searchParams }: PageProps<"/dashboard/inquiries">) {
  const { status: raw } = await searchParams;
  const status = INQUIRY_STATUSES.find((s) => s === raw) as InquiryStatus | undefined;
  const inquiries = await getMyInquiries({ status });

  return (
    <div>
      <PageHeader icon={ChatCircleTextIcon}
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
        <ul className="grid gap-4 xl:grid-cols-2">
          {inquiries.map((inq) => (
            <InquiryCard key={inq.id} inquiry={inq} />
          ))}
        </ul>
      )}
    </div>
  );
}
