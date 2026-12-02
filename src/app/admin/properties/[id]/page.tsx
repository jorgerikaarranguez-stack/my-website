import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  EnvelopeSimpleIcon,
  FlagIcon,
  PhoneIcon,
  UserIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ModerationActions } from "@/components/admin/moderation-actions";
import { AmenityList } from "@/components/public/amenity-list";
import { PropertyGallery } from "@/components/public/property-gallery";
import { RoomList } from "@/components/public/room-list";
import { SampleBadge } from "@/components/public/sample-badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { REPORT_REASONS, type ReportReason } from "@/lib/validations/contact";
import { getAdminProperty } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Review property" };

export default async function AdminPropertyPage({ params }: PageProps<"/admin/properties/[id]">) {
  const { id } = await params;
  const p = await getAdminProperty(id);
  if (!p) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/properties" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon /> All properties
        </Link>
        <PageHeader
          title={p.name}
          eyebrow={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge kind="property" status={p.status} />
              {p.is_featured && <Badge variant="brand">Featured</Badge>}
              {p.archived_at && <Badge variant="secondary">Archived</Badge>}
              {p.is_sample && <SampleBadge />}
            </div>
          }
          description={
            <>
              {p.street_address}, {p.barangays?.name}, {siteConfig.city}
              {p.status === "published" && !p.archived_at && (
                <>
                  {" · "}
                  <Link href={`/properties/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    Public page <ArrowSquareOutIcon />
                  </Link>
                </>
              )}
            </>
          }
          actions={<ModerationActions property={p} />}
        />
        {p.moderation_note && (p.status === "rejected" || p.status === "suspended") && (
          <p className="flex items-start gap-2 rounded-md bg-destructive-muted px-4 py-3 text-sm">
            <WarningCircleIcon className="mt-0.5 shrink-0 text-destructive" />
            <span><strong className="text-destructive">Reason given:</strong> {p.moderation_note}</span>
          </p>
        )}
      </div>

      <PropertyGallery photos={p.photos} name={p.name} />

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-8">
          <Block title="Description">
            <p className="leading-relaxed whitespace-pre-line">{p.description}</p>
          </Block>
          <Block title={`Rooms (${p.rooms.length})`}>
            <RoomList rooms={p.rooms} />
          </Block>
          {p.amenities.length > 0 && (
            <Block title="Amenities">
              <AmenityList amenities={p.amenities} />
            </Block>
          )}
          {p.house_rules && (
            <Block title="House rules">
              <p className="whitespace-pre-line">{p.house_rules}</p>
            </Block>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-card shadow-card p-5 text-sm">
            <h2 className="mb-3 font-semibold">Landlord</h2>
            <p className="flex items-center gap-2">
              <UserIcon className="text-muted-foreground" />
              <Link href={`/admin/landlords/${p.profiles?.id}`} className="font-medium text-primary hover:underline">
                {p.profiles?.full_name}
              </Link>
              {p.profiles?.status === "suspended" && <Badge variant="destructive">Suspended</Badge>}
            </p>
            <p className="mt-2 flex min-w-0 items-center gap-2"><EnvelopeSimpleIcon className="shrink-0 text-muted-foreground" /> <span className="truncate" title={p.profiles?.email}>{p.profiles?.email}</span></p>
            {p.profiles?.phone && <p className="mt-2 flex items-center gap-2"><PhoneIcon className="text-muted-foreground" /> {p.profiles.phone}</p>}
          </div>

          <div className="rounded-2xl border bg-card shadow-card p-5 text-sm">
            <h2 className="mb-3 font-semibold">Public contact details</h2>
            {[p.contact_name, p.contact_phone, p.contact_email, p.facebook_url].some(Boolean) ? (
              <ul className="space-y-1.5 break-all text-foreground/80">
                {p.contact_name && <li>{p.contact_name}</li>}
                {p.contact_phone && <li>{p.contact_phone}</li>}
                {p.contact_email && <li>{p.contact_email}</li>}
                {p.facebook_url && <li>{p.facebook_url}</li>}
              </ul>
            ) : (
              <p className="text-muted-foreground">None — inquiry form only.</p>
            )}
          </div>

          <div className="rounded-2xl border bg-card shadow-card p-5 text-sm">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <FlagIcon className="text-muted-foreground" /> Reports ({p.reports.length})
            </h2>
            {p.reports.length ? (
              <ul className="space-y-3">
                {p.reports.map((r) => (
                  <li key={r.id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{REPORT_REASONS[r.reason as ReportReason] ?? r.reason}</span>
                      <StatusBadge kind="report" status={r.status} />
                    </div>
                    <p className="text-foreground/80">{r.description}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(r.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No reports about this listing.</p>
            )}
            {p.reports.length > 0 && (
              <Link href="/admin/reports" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
                Manage reports
              </Link>
            )}
          </div>

          <ul className="space-y-1 px-1 text-xs text-muted-foreground">
            <li>Created {formatDate(p.created_at)}</li>
            {p.submitted_at && <li>Last submitted {formatDate(p.submitted_at)}</li>}
            {p.published_at && <li>First published {formatDate(p.published_at)}</li>}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
