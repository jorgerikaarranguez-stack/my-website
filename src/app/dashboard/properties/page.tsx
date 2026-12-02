import { ArchiveIcon, BedIcon, BuildingsIcon, MapPinIcon, PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { ViewTabs } from "@/components/dashboard/view-tabs";
import { PropertyImage } from "@/components/public/property-image";
import { SampleBadge } from "@/components/public/sample-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { getMyProperties } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "My properties" };

export default async function MyPropertiesPage({ searchParams }: PageProps<"/dashboard/properties">) {
  const { view } = await searchParams;
  const archived = view === "archived";
  const properties = await getMyProperties({ archived });

  return (
    <div>
      <PageHeader
        title="My properties"
        description="Manage your boarding houses, their rooms, and their photos."
        actions={
          <Button asChild className="h-10">
            <Link href="/dashboard/properties/new">
              <PlusIcon /> Add property
            </Link>
          </Button>
        }
      />

      <ViewTabs
        label="Property views"
        tabs={[
          { label: "Active", href: "/dashboard/properties", active: !archived },
          { label: "Archived", href: "/dashboard/properties?view=archived", active: archived },
        ]}
      />

      {properties.length === 0 ? (
        archived ? (
          <EmptyState icon={ArchiveIcon} title="No archived properties" description="Properties you archive will appear here." />
        ) : (
          <EmptyState
            icon={BuildingsIcon}
            title="Add your first property"
            description="Create a listing, add its rooms and photos, then submit it for review."
            action={
              <Button asChild>
                <Link href="/dashboard/properties/new">
                  <PlusIcon /> Add property
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <ul className="grid gap-4">
          {properties.map((p) => (
            <li key={p.id}>
              <article className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:items-center">
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md sm:w-36">
                  <PropertyImage path={p.coverPath} alt="" sizes="144px" />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">
                      <span className="text-muted-foreground">Property {p.number}:</span> {p.name}
                    </h2>
                    <StatusBadge kind="property" status={p.status} />
                    {p.is_sample && <SampleBadge />}
                  </div>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPinIcon aria-hidden /> {p.barangayName}
                  </p>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <BedIcon aria-hidden />
                    {p.roomCount} {p.roomCount === 1 ? "room" : "rooms"}, {p.availableRooms} vacant
                  </p>
                  {p.status === "rejected" || p.status === "suspended" ? (
                    <p className="text-sm text-destructive">Reason: {p.moderation_note}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                  <Button asChild className="h-10">
                    <Link href={`/dashboard/properties/${p.id}`} aria-label={`Edit ${p.name}`}>
                      <PencilSimpleIcon /> Edit
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-10">
                    <Link href={`/dashboard/properties/${p.id}/rooms`} aria-label={`Manage rooms of ${p.name}`}>
                      <BedIcon /> Manage rooms
                    </Link>
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
