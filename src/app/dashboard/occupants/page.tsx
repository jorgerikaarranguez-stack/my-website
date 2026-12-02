import { BedIcon, PencilSimpleIcon, PlusIcon, TrashIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { MoveOutDialog } from "@/components/dashboard/move-out-dialog";
import { OccupantDialog } from "@/components/dashboard/occupant-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { deleteOccupantAction } from "@/server/actions/records";
import { getMyRoomOptions, getOccupancyByProperty, type OccupancyProperty } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Occupants" };

const people = (n: number) => `${n} ${n === 1 ? "occupant" : "occupants"}`;

export default async function OccupantsPage() {
  const [properties, roomOptions] = await Promise.all([getOccupancyByProperty(), getMyRoomOptions()]);
  const total = properties.reduce((n, p) => n + p.occupantCount, 0);

  return (
    <div>
      <PageHeader
        title="Occupants"
        description="Current occupants, grouped by property and room. Room availability updates automatically when people move in or out."
        actions={
          <OccupantDialog
            roomOptions={roomOptions}
            trigger={
              <Button className="h-10" disabled={!roomOptions.length}>
                <PlusIcon /> Add occupant
              </Button>
            }
          />
        }
      />

      {!roomOptions.length ? (
        <EmptyState
          icon={UsersIcon}
          title="Add a room first"
          description="Occupants are recorded per room. Create a property and its rooms, then come back here."
          action={
            <Button asChild variant="outline">
              <Link href="/dashboard/properties">Go to my properties</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          <p className="text-sm text-muted-foreground">
            {people(total)} living in your properties right now. Past occupants are hidden here; their records and payment
            history are kept.
          </p>
          {properties
            .filter((p) => p.rooms.length > 0)
            .map((property) => (
              <PropertyGroup key={property.id} property={property} roomOptions={roomOptions} />
            ))}
        </div>
      )}
    </div>
  );
}

function PropertyGroup({
  property,
  roomOptions,
}: {
  property: OccupancyProperty;
  roomOptions: Awaited<ReturnType<typeof getMyRoomOptions>>;
}) {
  return (
    <section aria-labelledby={`prop-${property.id}`} className="rounded-lg border bg-card">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-4">
        <h2 id={`prop-${property.id}`} className="text-lg font-semibold">
          <span className="text-muted-foreground">Property {property.number}:</span> {property.name}
        </h2>
        <p className="text-sm font-medium">
          {people(property.occupantCount)}
          <span className="font-normal text-muted-foreground">
            {" "}
            in {property.rooms.length} {property.rooms.length === 1 ? "room" : "rooms"}
          </span>
        </p>
      </header>

      <ul className="divide-y">
        {property.rooms.map((room) => (
          <li key={room.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-medium">
                <BedIcon className="text-muted-foreground" aria-hidden /> {room.name}
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  {room.current.length} of {room.capacity} {room.pricing_type === "per_bed" ? "beds filled" : "max"}
                </span>
                <StatusBadge kind="room" status={room.status} />
              </div>
            </div>

            {room.current.length === 0 ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>No current occupants.</span>
                {room.status !== "unavailable" && (
                  <OccupantDialog
                    roomOptions={roomOptions}
                    defaultRoomId={room.id}
                    trigger={
                      <Button variant="outline" size="sm" className="h-9">
                        <PlusIcon /> Add occupant
                      </Button>
                    }
                  />
                )}
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {room.current.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-medium">{o.full_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Moved in {formatDate(o.move_in_date)}
                        {o.contact_phone ? `, ${o.contact_phone}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <MoveOutDialog occupantId={o.id} name={o.full_name} moveInDate={o.move_in_date} />
                      <OccupantDialog
                        roomOptions={roomOptions}
                        occupant={{
                          id: o.id,
                          values: {
                            roomId: room.id,
                            fullName: o.full_name,
                            contactPhone: o.contact_phone ?? "",
                            moveInDate: o.move_in_date,
                            moveOutDate: o.move_out_date ?? "",
                            notes: o.notes ?? "",
                          },
                        }}
                        trigger={
                          <Button variant="ghost" size="sm" aria-label={`Edit ${o.full_name}`}>
                            <PencilSimpleIcon /> <span className="hidden md:inline">Edit</span>
                          </Button>
                        }
                      />
                      <ConfirmDialog
                        trigger={
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            aria-label={`Delete ${o.full_name}`}
                          >
                            <TrashIcon />
                          </Button>
                        }
                        title={`Delete ${o.full_name}?`}
                        description="Only use this for records entered by mistake. Occupants with payment records can't be deleted — record a move-out instead."
                        confirmLabel="Delete"
                        destructive
                        action={deleteOccupantAction.bind(null, o.id)}
                        successMessage="Occupant deleted."
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
