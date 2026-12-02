import { ArchiveIcon, BedIcon, BuildingsIcon, MapPinIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { PropertyImage } from "@/components/public/property-image";
import { SampleBadge } from "@/components/public/sample-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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

      <nav aria-label="Property views" className="mb-6 flex gap-1 border-b">
        {[
          { label: "Active", href: "/dashboard/properties", active: !archived },
          { label: "Archived", href: "/dashboard/properties?view=archived", active: archived },
        ].map((tab) => (
          <Link
            key={tab.label}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium",
              tab.active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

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
              <Link
                href={`/dashboard/properties/${p.id}`}
                className="flex flex-col gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex-row sm:items-center"
              >
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md sm:w-32">
                  <PropertyImage path={p.coverPath} alt="" sizes="128px" />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{p.name}</h2>
                    <StatusBadge kind="property" status={p.status} />
                    {p.is_sample && <SampleBadge />}
                  </div>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPinIcon aria-hidden /> {p.barangayName}
                  </p>
                  {p.status === "rejected" || p.status === "suspended" ? (
                    <p className="text-sm text-destructive">Reason: {p.moderation_note}</p>
                  ) : null}
                </div>
                <p className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                  <BedIcon aria-hidden />
                  {p.roomCount} {p.roomCount === 1 ? "room" : "rooms"} · {p.availableRooms} available
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
