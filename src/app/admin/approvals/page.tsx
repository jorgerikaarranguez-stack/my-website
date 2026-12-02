import { BedIcon, CheckCircleIcon, ImagesIcon, MapPinIcon, UserIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { PropertyImage } from "@/components/public/property-image";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getPendingListings } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Listing approvals" };

export default async function ApprovalsPage() {
  const pending = await getPendingListings();

  return (
    <div>
      <PageHeader
        title="Listing approvals"
        description="New and edited listings wait here until you approve or reject them. Oldest first."
      />
      {!pending.length ? (
        <EmptyState icon={CheckCircleIcon} title="All caught up" description="There are no listings waiting for review." />
      ) : (
        <ul className="grid gap-4">
          {pending.map((p) => {
            const cover = p.property_photos.find((ph) => ph.is_cover) ?? p.property_photos[0];
            return (
              <li key={p.id} className="flex flex-col gap-4 rounded-2xl border bg-card shadow-card p-4 sm:flex-row sm:items-center">
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md sm:w-36">
                  <PropertyImage path={cover?.storage_path} alt="" sizes="144px" />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="font-semibold">{p.name}</h2>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><UserIcon aria-hidden /> {p.profiles?.full_name}</span>
                    <span className="flex items-center gap-1"><MapPinIcon aria-hidden /> {p.barangays?.name}</span>
                    <span className="flex items-center gap-1"><BedIcon aria-hidden /> {p.rooms.length} rooms</span>
                    <span className="flex items-center gap-1"><ImagesIcon aria-hidden /> {p.property_photos.length} photos</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Submitted {p.submitted_at ? formatDate(p.submitted_at) : "—"}
                    {p.published_at ? " · edit of a previously published listing" : " · new listing"}
                  </p>
                </div>
                <Button asChild className="shrink-0">
                  <Link href={`/admin/properties/${p.id}`}>Review</Link>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
