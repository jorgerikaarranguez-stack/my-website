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
import { StatCard, StatGroup } from "@/components/shared/stat-card";
import { OccupancyBar } from "@/components/dashboard/occupancy-bar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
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
          <Button asChild>
            <Link href="/dashboard/properties/new">
              <PlusIcon /> Add property
            </Link>
          </Button>
        }
      />

      {announcements.length > 0 && (
        <section aria-label="Announcements" className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex gap-3 rounded-xl border border-info/25 bg-info-muted p-5">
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
        <h2 id="summary-heading" className="text-xl font-semibold">
          All properties
        </h2>
        <StatGroup>
          <StatCard label="Properties" value={summary.properties} icon={BuildingsIcon} href="/dashboard/properties" />
          <StatCard label="Total rooms" value={summary.totalRooms} icon={BedIcon} />
          <StatCard
            label="Vacant rooms"
            value={summary.vacantRooms}
            icon={DoorOpenIcon}
            hint={summary.totalRooms ? `${summary.vacantRooms} of ${summary.totalRooms} rooms` : undefined}
          />
          <StatCard
            label="Occupied rooms"
            value={summary.occupiedRooms}
            icon={UsersIcon}
            href="/dashboard/occupants"
           
            hint={summary.totalRooms ? `${summary.occupiedRooms} of ${summary.totalRooms} rooms` : undefined}
          />
          <StatCard
            label="New inquiries"
            value={summary.newInquiries}
            icon={ChatCircleTextIcon}
            href="/dashboard/inquiries?status=new"
            tone={summary.newInquiries ? "attention" : "default"}
            hint={summary.newInquiries ? "Waiting for a reply" : "All caught up"}
          />
        </StatGroup>
      </section>

      {/* One card per property. */}
      <section aria-labelledby="properties-heading" className="space-y-3">
        <h2 id="properties-heading" className="text-xl font-semibold">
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
    <article className="flex h-full flex-col rounded-xl border bg-card">
      <header className="flex items-start justify-between gap-3 p-5 pb-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Property {p.number}</p>
          <h3 className="text-lg leading-snug font-semibold">
            <span className="sr-only">Property {p.number}: </span>
            {p.name}
          </h3>
        </div>
        <StatusBadge kind="property" status={p.status} />
      </header>

      <div className="px-5">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium">Occupancy</span>
          <span className="text-muted-foreground">
            {p.totalRooms ? `${p.occupiedRooms} of ${p.totalRooms} rooms occupied` : "No rooms yet"}
          </span>
        </div>
        <OccupancyBar occupied={p.occupiedRooms} total={p.totalRooms} />
      </div>

      <dl className="mt-5 grid grid-cols-2 border-t sm:grid-cols-4 [&>div]:border-b [&>div:nth-child(odd)]:border-r sm:[&>div]:border-b-0 sm:[&>div:not(:last-child)]:border-r">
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
        <Metric
          label="New inquiries"
          value={p.newInquiries}
          note={p.newInquiries ? "Waiting for your reply" : "None waiting"}
          attention={p.newInquiries > 0}
        />
      </dl>
      {p.unavailableRooms > 0 && (
        <p className="border-t px-5 pt-3 text-sm text-muted-foreground">
          {p.unavailableRooms} {p.unavailableRooms === 1 ? "room is" : "rooms are"} marked unavailable.
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 border-t px-5 py-4">
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/properties/${p.id}/rooms`}>
            <BedIcon /> Manage rooms
          </Link>
        </Button>
        {p.newInquiries > 0 && (
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/inquiries?status=new">
              <ChatCircleTextIcon /> View inquiries
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

function Metric({ label, value, note, attention }: { label: string; value: number; note?: string; attention?: boolean }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-2xl font-bold tabular-nums", attention && "text-warning")}>{value}</dd>
      {note && <dd className={cn("mt-0.5 text-sm", attention ? "font-medium text-warning" : "text-muted-foreground")}>{note}</dd>}
    </div>
  );
}
