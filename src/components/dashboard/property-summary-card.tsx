import {
  ArrowUpRightIcon,
  BedIcon,
  ChatCircleTextIcon,
  DoorOpenIcon,
  MapPinIcon,
  PencilSimpleIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { OccupancyBar } from "@/components/dashboard/occupancy-bar";
import { PropertyImage } from "@/components/public/property-image";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { OverviewProperty } from "@/server/queries/landlord";

/** Landlord overview card for one property: cover photo with name and status, fact tiles, occupancy bar, actions. */
export function PropertySummaryCard({ property: p }: { property: OverviewProperty }) {
  const roomsHref = `/dashboard/properties/${p.id}/rooms`;
  return (
    <article className="surface flex h-full flex-col p-2">
      <div className="relative aspect-[16/8] overflow-hidden rounded-[1.25rem] bg-muted">
        <PropertyImage path={p.coverPath} alt="" sizes="(min-width: 1280px) 40vw, 100vw" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold">Property {p.number}</span>
          <span className="rounded-full bg-card">
            <StatusBadge kind="property" status={p.status} />
          </span>
        </div>
        <div className="absolute inset-x-4 bottom-3 text-white">
          <h3 className="text-xl leading-snug font-semibold">
            <span className="sr-only">Property {p.number}: </span>
            {p.name}
          </h3>
          {p.barangayName && (
            <p className="flex items-center gap-1 text-sm text-white/90">
              <MapPinIcon aria-hidden /> {p.barangayName}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pt-4 pb-3">
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Metric icon={BedIcon} label="Total rooms" value={p.totalRooms} href={roomsHref} linkLabel={`Manage rooms of ${p.name}`} />
          <Metric
            icon={DoorOpenIcon}
            label="Vacant rooms"
            value={p.vacantRooms}
            href={roomsHref}
            linkLabel={`Vacant rooms of ${p.name}`}
            note={p.totalRooms ? `${p.vacantRooms} of ${p.totalRooms} vacant` : "No rooms yet"}
          />
          <Metric
            icon={UsersIcon}
            label="Occupied rooms"
            value={p.occupiedRooms}
            href="/dashboard/occupants"
            linkLabel="Occupants"
            note={p.totalRooms ? `${p.occupiedRooms} of ${p.totalRooms} occupied` : undefined}
          />
          <Metric
            icon={ChatCircleTextIcon}
            label="New inquiries"
            value={p.newInquiries}
            href="/dashboard/inquiries?status=new"
            linkLabel="New inquiries"
            note={p.newInquiries ? "Waiting for reply" : "None waiting"}
            attention={p.newInquiries > 0}
          />
        </dl>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">Occupancy</span>
            <span className="text-muted-foreground">
              {p.totalRooms ? `${p.occupiedRooms} of ${p.totalRooms} rooms occupied` : "No rooms yet"}
            </span>
          </div>
          <OccupancyBar occupied={p.occupiedRooms} total={p.totalRooms} />
          {p.unavailableRooms > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              {p.unavailableRooms} {p.unavailableRooms === 1 ? "room is" : "rooms are"} marked unavailable.
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Button asChild size="sm">
            <Link href={`/dashboard/properties/${p.id}/rooms`}>
              <BedIcon /> Manage rooms
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/properties/${p.id}`}>
              <PencilSimpleIcon /> Edit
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

function Metric({
  icon: IconComponent,
  label,
  value,
  note,
  attention,
  href,
  linkLabel,
}: {
  icon: typeof BedIcon;
  label: string;
  value: number;
  note?: string;
  attention?: boolean;
  /** When set, the whole tile opens this page (arrow in the corner, like the summary tiles). */
  href?: string;
  linkLabel?: string;
}) {
  return (
    // In a <dl> the label (dt) must come first; CSS order shows the number above it.
    <div
      className={cn(
        "group relative flex flex-col rounded-2xl px-3.5 py-3",
        attention ? "bg-warning-muted" : "bg-muted",
        href && "transition-colors hover:bg-olive-muted has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50",
      )}
    >
      <dt className="order-2 mt-1 text-sm font-medium">{label}</dt>
      <dd className={cn("order-1 mt-2 text-2xl leading-none font-bold tabular-nums", attention && "text-warning")}>
        <span className="mb-2 flex items-start justify-between gap-2">
          <IconComponent className={cn("block size-5", attention ? "text-warning" : "text-olive-strong")} aria-hidden />
          {href && (
            <Link
              href={href}
              aria-label={linkLabel ?? label}
              className="flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none"
            >
              <ArrowUpRightIcon className="size-3.5" aria-hidden />
            </Link>
          )}
        </span>
        {value}
      </dd>
      {note && <dd className={cn("order-3 text-xs", attention ? "font-medium text-warning" : "text-muted-foreground")}>{note}</dd>}
    </div>
  );
}
