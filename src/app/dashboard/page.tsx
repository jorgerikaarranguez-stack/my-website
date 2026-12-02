import {
  BedIcon,
  BuildingsIcon,
  ChatCircleTextIcon,
  DoorOpenIcon,
  MegaphoneIcon,
  PlusIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getLandlordOverview, type OverviewProperty } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Dashboard" };

export default async function LandlordDashboardPage() {
  const { user, properties, summary, announcements } = await getLandlordOverview();

  return (
    <div className="space-y-10">
      <PageHeader
        title={`Welcome, ${user.fullName.split(" ")[0]}`}
        description="Room and inquiry numbers for each of your properties."
        actions={
          <Button asChild className="h-10">
            <Link href="/dashboard/properties/new">
              <PlusIcon /> Add property
            </Link>
          </Button>
        }
      />

      {announcements.length > 0 && (
        <section aria-label="Announcements" className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex gap-3 rounded-lg border border-info/20 bg-info-muted p-4">
              <MegaphoneIcon className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold">{a.title}</p>
                <p className="mt-0.5 text-sm whitespace-pre-line text-foreground/80">{a.body}</p>
                {a.published_at && <p className="mt-1 text-xs text-muted-foreground">{formatDate(a.published_at)}</p>}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Account-wide summary — every number shown on its own, never combined. */}
      <section aria-labelledby="summary-heading" className="space-y-3">
        <h2 id="summary-heading" className="text-lg font-semibold">
          All properties
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Properties" value={summary.properties} icon={BuildingsIcon} href="/dashboard/properties" />
          <StatCard label="Total rooms" value={summary.totalRooms} icon={BedIcon} />
          <StatCard label="Vacant rooms" value={summary.vacantRooms} icon={DoorOpenIcon} />
          <StatCard label="Occupied rooms" value={summary.occupiedRooms} icon={UsersIcon} href="/dashboard/occupants" />
          <StatCard
            label="New inquiries"
            value={summary.newInquiries}
            icon={ChatCircleTextIcon}
            href="/dashboard/inquiries?status=new"
          />
        </div>
      </section>

      {/* One card per property. */}
      <section aria-labelledby="properties-heading" className="space-y-3">
        <h2 id="properties-heading" className="text-lg font-semibold">
          By property
        </h2>
        {properties.length === 0 ? (
          <EmptyState
            icon={BuildingsIcon}
            title="Add your first property"
            description="Each property gets its own card here with its rooms, vacancies, and inquiries."
            action={
              <Button asChild>
                <Link href="/dashboard/properties/new">
                  <PlusIcon /> Add property
                </Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-4 xl:grid-cols-2">
            {properties.map((p) => (
              <li key={p.id}>
                <PropertySummaryCard property={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PropertySummaryCard({ property: p }: { property: OverviewProperty }) {
  return (
    <article className="flex h-full flex-col rounded-lg border bg-card p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">
          <span className="text-muted-foreground">Property {p.number}:</span> {p.name}
        </h3>
        <StatusBadge kind="property" status={p.status} />
      </header>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Total rooms" value={p.totalRooms} />
        <Metric
          label="Vacant rooms"
          value={p.vacantRooms}
          note={p.totalRooms ? `${p.vacantRooms} of ${p.totalRooms} rooms vacant` : "No rooms yet"}
        />
        <Metric
          label="Occupied rooms"
          value={p.occupiedRooms}
          note={p.totalRooms ? `${p.occupiedRooms} of ${p.totalRooms} rooms occupied` : undefined}
        />
        <Metric label="New inquiries" value={p.newInquiries} note={p.newInquiries ? "Waiting for your reply" : "None waiting"} />
      </dl>
      {p.unavailableRooms > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          {p.unavailableRooms} {p.unavailableRooms === 1 ? "room is" : "rooms are"} marked unavailable.
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Button asChild variant="outline" className="h-10">
          <Link href={`/dashboard/properties/${p.id}/rooms`}>
            <BedIcon /> Manage rooms
          </Link>
        </Button>
        {p.newInquiries > 0 && (
          <Button asChild variant="ghost" className="h-10">
            <Link href="/dashboard/inquiries?status=new">
              <ChatCircleTextIcon /> View inquiries
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

function Metric({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded-md bg-muted/60 px-3 py-2.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
    </div>
  );
}
