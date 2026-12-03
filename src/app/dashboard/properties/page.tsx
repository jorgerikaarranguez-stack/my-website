import {
  ArchiveIcon,
  BedIcon,
  BuildingsIcon,
  DoorOpenIcon,
  MapPinIcon,
  PencilSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react/ssr";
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
      <PageHeader icon={BuildingsIcon}
        title="My properties"
        description="Manage your boarding houses, their rooms, and their photos."
        actions={
          <Button asChild>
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
        <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {properties.map((p) => (
            <li key={p.id}>
              <article className="surface flex h-full flex-col p-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted">
                  <PropertyImage path={p.coverPath} alt="" sizes="(min-width: 768px) 45vw, 100vw" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold">Property {p.number}</span>
                    <span className="rounded-full bg-card">
                      <StatusBadge kind="property" status={p.status} />
                    </span>
                    {p.is_sample && <SampleBadge className="bg-card" />}
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 px-3 pt-4 pb-3">
                  <div>
                    <h2 className="text-lg leading-snug font-semibold">
                      <span className="sr-only">Property {p.number}: </span>
                      {p.name}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPinIcon aria-hidden /> {p.barangayName}
                    </p>
                  </div>
                  <ul className="flex flex-wrap gap-2 text-sm">
                    <li className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium">
                      <BedIcon className="size-[1.125rem] text-olive-strong" aria-hidden />
                      {p.roomCount} {p.roomCount === 1 ? "room" : "rooms"}
                    </li>
                    <li className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium">
                      <DoorOpenIcon className="size-[1.125rem] text-olive-strong" aria-hidden />
                      {p.availableRooms} vacant
                    </li>
                  </ul>
                  {p.status === "rejected" || p.status === "suspended" ? (
                    <p className="rounded-2xl bg-destructive-muted px-3.5 py-2.5 text-sm text-destructive">
                      Reason: {p.moderation_note}
                    </p>
                  ) : null}
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    <Button asChild size="sm">
                      <Link href={`/dashboard/properties/${p.id}`} aria-label={`Edit ${p.name}`}>
                        <PencilSimpleIcon /> Edit
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/dashboard/properties/${p.id}/rooms`} aria-label={`Manage rooms of ${p.name}`}>
                        <BedIcon /> Manage rooms
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
