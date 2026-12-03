import {
  BedIcon,
  CheckCircleIcon,
  ImagesIcon,
  ListChecksIcon,
  MapPinIcon,
  UserIcon,
} from "@phosphor-icons/react/ssr";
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
      <PageHeader icon={ListChecksIcon}
        title="Listing approvals"
        description="New and edited listings wait here until you approve or reject them. Oldest first."
      />
      {!pending.length ? (
        <EmptyState icon={CheckCircleIcon} title="All caught up" description="There are no listings waiting for review." />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {pending.map((p) => {
            const cover = p.property_photos.find((ph) => ph.is_cover) ?? p.property_photos[0];
            return (
              <li key={p.id} className="surface flex flex-col p-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted">
                  <PropertyImage path={cover?.storage_path} alt="" sizes="(min-width: 768px) 45vw, 100vw" />
                  <span className="absolute top-3 left-3 rounded-full bg-card px-3 py-1 text-xs font-semibold">
                    {p.published_at ? "Edited listing" : "New listing"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 px-3 pt-4 pb-3">
                  <h2 className="text-lg leading-snug font-semibold">{p.name}</h2>
                  <ul className="flex flex-wrap gap-2 text-sm">
                    <li className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium"><UserIcon className="size-[1.125rem] text-olive-strong" aria-hidden /> {p.profiles?.full_name}</li>
                    <li className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium"><MapPinIcon className="size-[1.125rem] text-olive-strong" aria-hidden /> {p.barangays?.name}</li>
                    <li className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium"><BedIcon className="size-[1.125rem] text-olive-strong" aria-hidden /> {p.rooms.length} rooms</li>
                    <li className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium"><ImagesIcon className="size-[1.125rem] text-olive-strong" aria-hidden /> {p.property_photos.length} photos</li>
                  </ul>
                  <p className="text-sm text-muted-foreground">
                    Submitted {p.submitted_at ? formatDate(p.submitted_at) : "—"}
                    {p.published_at ? ". Edit of a previously published listing." : ". New listing."}
                  </p>
                  <Button asChild className="mt-auto self-start">
                    <Link href={`/admin/properties/${p.id}`}>Review listing</Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
