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
            <div key={a.id} className="flex gap-4 rounded-2xl border border-info/20 bg-info-muted p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-info">
                <MegaphoneIcon weight="duotone" className="size-5" aria-hidden />
              </span>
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          <StatCard label="Properties" value={summary.properties} icon={BuildingsIcon} href="/dashboard/properties" tone="brown" />
          <StatCard label="Total rooms" value={summary.totalRooms} icon={BedIcon} tone="clay" />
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
            tone="info"
            hint={summary.totalRooms ? `${summary.occupiedRooms} of ${summary.totalRooms} rooms` : undefined}
          />
          <StatCard
            label="New inquiries"
            value={summary.newInquiries}
            icon={ChatCircleTextIcon}
            href="/dashboard/inquiries?status=new"
            tone={summary.newInquiries ? "attention" : "olive"}
            hint={summary.newInquiries ? "Waiting for a reply" : "All caught up"}
          />
        </div>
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
  const occupiedShare = p.totalRooms ? Math.round((p.occupiedRooms / p.totalRooms) * 100) : 0;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-card">
      <header className="flex items-start gap-4 p-5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-muted text-primary">
          <BuildingsIcon weight="duotone" className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Property {p.number}</p>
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
        <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-olive" style={{ width: `${occupiedShare}%` }} />
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 px-5 sm:grid-cols-4">
        <Metric label="Total rooms" value={p.totalRooms} className="bg-muted/70" />
        <Metric
          label="Vacant rooms"
          value={p.vacantRooms}
          note={p.totalRooms ? `${p.vacantRooms} of ${p.totalRooms} rooms vacant` : "No rooms yet"}
          className="bg-olive-muted"
        />
        <Metric
          label="Occupied rooms"
          value={p.occupiedRooms}
          note={p.totalRooms ? `${p.occupiedRooms} of ${p.totalRooms} rooms occupied` : undefined}
          className="bg-info-muted"
        />
        <Metric
          label="New inquiries"
          value={p.newInquiries}
          note={p.newInquiries ? "Waiting for your reply" : "None waiting"}
          className={p.newInquiries ? "bg-warning-muted" : "bg-muted/70"}
        />
      </dl>
      {p.unavailableRooms > 0 && (
        <p className="mt-3 px-5 text-sm text-muted-foreground">
          {p.unavailableRooms} {p.unavailableRooms === 1 ? "room is" : "rooms are"} marked unavailable.
        </p>
      )}

      <div className="mt-auto pt-5">
        <div className="flex flex-wrap gap-2 border-t bg-muted/30 px-5 py-4">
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
      </div>
    </article>
  );
}

function Metric({ label, value, note, className }: { label: string; value: number; note?: string; className?: string }) {
  return (
    <div className={cn("rounded-xl px-3.5 py-3", className)}>
      <dt className="text-sm font-medium text-foreground/80">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
      {note && <dd className="mt-0.5 text-xs text-foreground/75">{note}</dd>}
    </div>
  );
}
