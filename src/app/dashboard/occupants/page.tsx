import {
  BedIcon,
  PencilSimpleIcon,
  PlusIcon,
  ReceiptIcon,
  TrashIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { MoveOutDialog } from "@/components/dashboard/move-out-dialog";
import { MoveRoomDialog } from "@/components/dashboard/move-room-dialog";
import { RoomBoard } from "@/components/dashboard/room-board";
import { OccupantDialog } from "@/components/dashboard/occupant-dialog";
import { PaymentDialog } from "@/components/dashboard/payment-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CsvButton } from "@/components/shared/csv-button";
import { EmptyState } from "@/components/shared/empty-state";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { currentMonthRange, ordinal, rentDueDay } from "@/lib/dates";
import { formatDate, suggestedRent } from "@/lib/format";
import { deleteOccupantAction } from "@/server/actions/records";
import {
  getMyRoomOptions,
  getOccupancyByProperty,
  getOccupantOptions,
  type OccupancyProperty,
  type OccupantOption,
} from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Occupants" };

const people = (n: number) => `${n} ${n === 1 ? "occupant" : "occupants"}`;

export default async function OccupantsPage() {
  const [properties, roomOptions, occupantOptions] = await Promise.all([
    getOccupancyByProperty(),
    getMyRoomOptions(),
    getOccupantOptions(),
  ]);
  const total = properties.reduce((n, p) => n + p.occupantCount, 0);
  const csvRows = properties.flatMap((p) =>
    p.rooms.flatMap((room) =>
      room.current.map((o) => ({
        Property: p.name,
        Room: room.name,
        Name: o.full_name,
        Phone: o.contact_phone ?? "",
        "Moved in": o.move_in_date,
        "Usual rent": suggestedRent(
          room.monthly_price,
          room.pricing_type,
          room.current.length,
        ),
        Notes: o.notes ?? "",
      })),
    ),
  );

  return (
    <div>
      <PageHeader
        icon={UsersIcon}
        title="Occupants"
        description="Current occupants, grouped by property and room. Room availability updates automatically when people move in or out."
        actions={
          <OccupantDialog
            roomOptions={roomOptions}
            trigger={
              <Button disabled={!roomOptions.length}>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {people(total)} living in your properties right now. Past
              occupants are hidden here; their records and payment history are
              kept.
            </p>
            <CsvButton
              rows={csvRows}
              filename={`abodee-occupants-${new Date().toISOString().slice(0, 10)}.csv`}
            />
          </div>
          {properties
            .filter((p) => p.rooms.length > 0)
            .map((property) => (
              <PropertyGroup
                key={property.id}
                property={property}
                roomOptions={roomOptions}
                occupantOptions={occupantOptions}
              />
            ))}
        </div>
      )}
    </div>
  );
}

function PropertyGroup({
  property,
  roomOptions,
  occupantOptions,
}: {
  property: OccupancyProperty;
  roomOptions: Awaited<ReturnType<typeof getMyRoomOptions>>;
  occupantOptions: OccupantOption[];
}) {
  return (
    <section aria-labelledby={`prop-${property.id}`} className="surface">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-4">
        <h2 id={`prop-${property.id}`} className="text-lg font-semibold">
          <span className="mr-2 rounded-full bg-muted px-3 py-1 align-middle text-xs font-semibold">
            Property {property.number}
          </span>
          <span className="sr-only">: </span>
          {property.name}
        </h2>
        <p className="text-sm font-medium">
          {people(property.occupantCount)}
          <span className="font-normal text-muted-foreground">
            {" "}
            in {property.rooms.length}{" "}
            {property.rooms.length === 1 ? "room" : "rooms"}
          </span>
        </p>
      </header>

      {property.rooms.length > 0 && <RoomBoard rooms={property.rooms} />}

      <ul className="divide-y">
        {property.rooms.map((room) => (
          <li
            key={room.id}
            id={`room-${room.id}`}
            className="scroll-mt-24 px-5 py-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-3 font-semibold">
                <span className="flex size-9 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
                  <BedIcon className="size-5" aria-hidden />
                </span>
                {room.name}
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  {room.current.length} of {room.capacity}{" "}
                  {room.pricing_type === "per_bed" ? "beds filled" : "max"}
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
                      <Button variant="outline" size="sm">
                        <PlusIcon /> Add occupant
                      </Button>
                    }
                  />
                )}
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {room.current.map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <InitialsAvatar name={o.full_name} />
                      <div className="min-w-0">
                        <p className="font-medium">{o.full_name}</p>
                        <p className="text-sm text-muted-foreground">
                          Moved in {formatDate(o.move_in_date)}
                          {o.contact_phone ? `, ${o.contact_phone}` : ""}
                          {`, rent due the ${ordinal(rentDueDay(o.rent_due_day, o.move_in_date))}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <PaymentDialog
                        occupantOptions={occupantOptions}
                        defaults={{
                          occupantId: o.id,
                          amount: String(
                            suggestedRent(
                              room.monthly_price,
                              room.pricing_type,
                              room.current.length,
                            ),
                          ),
                          periodStart: currentMonthRange().start,
                          periodEnd: currentMonthRange().end,
                        }}
                        trigger={
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Record a payment for ${o.full_name}`}
                          >
                            <ReceiptIcon />{" "}
                            <span className="hidden md:inline">Payment</span>
                          </Button>
                        }
                      />
                      <MoveRoomDialog
                        name={o.full_name}
                        roomOptions={roomOptions}
                        occupant={{
                          id: o.id,
                          values: {
                            roomId: room.id,
                            fullName: o.full_name,
                            contactPhone: o.contact_phone ?? "",
                            moveInDate: o.move_in_date,
                            moveOutDate: "",
                            rentDueDay: o.rent_due_day ?? "",
                            notes: o.notes ?? "",
                          },
                        }}
                      />
                      <MoveOutDialog
                        occupantId={o.id}
                        name={o.full_name}
                        moveInDate={o.move_in_date}
                      />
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
                            rentDueDay: o.rent_due_day ?? "",
                            notes: o.notes ?? "",
                          },
                        }}
                        trigger={
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${o.full_name}`}
                          >
                            <PencilSimpleIcon />{" "}
                            <span className="hidden md:inline">Edit</span>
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
                {/* Space left in this room: add the next person here directly. */}
                {room.status === "available" &&
                  room.current.length < room.capacity && (
                    <li className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed px-3 py-2 text-sm text-muted-foreground">
                      <span>
                        {room.capacity - room.current.length}{" "}
                        {room.capacity - room.current.length === 1
                          ? "space"
                          : "spaces"}{" "}
                        left
                      </span>
                      <OccupantDialog
                        roomOptions={roomOptions}
                        defaultRoomId={room.id}
                        trigger={
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Add an occupant to ${room.name}`}
                          >
                            <PlusIcon /> Add occupant
                          </Button>
                        }
                      />
                    </li>
                  )}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
