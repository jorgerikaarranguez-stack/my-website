import { BedIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { RoomDialog } from "@/components/dashboard/room-dialog";
import { RoomRowActions } from "@/components/dashboard/room-row-actions";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPeso, pricingSuffix } from "@/lib/format";
import { getRoomsForProperty } from "@/server/queries/landlord";
import { getLookups } from "@/server/queries/listings";

export default async function PropertyRoomsPage({ params }: PageProps<"/dashboard/properties/[id]/rooms">) {
  const { id } = await params;
  const [rooms, { roomTypes }] = await Promise.all([getRoomsForProperty(id), getLookups()]);
  const addButton = (
    <RoomDialog
      propertyId={id}
      roomTypes={roomTypes}
      trigger={
        <Button>
          <PlusIcon /> Add room
        </Button>
      }
    />
  );

  if (!rooms.length) {
    return (
      <EmptyState
        icon={BedIcon}
        title="No rooms yet"
        description="Add each room or bedspace with its price and capacity. You need at least one room to submit the listing."
        action={addButton}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {rooms.filter((r) => !r.archived_at).length} active rooms. Record occupants on the{" "}
          <Link href="/dashboard/occupants" className="font-medium text-primary hover:underline">
            Occupants
          </Link>{" "}
          page.
        </p>
        {addButton}
      </div>

      <div className="overflow-hidden surface">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Price</TableHead>
              <TableHead className="hidden sm:table-cell">Occupancy</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.map((room) => (
              <TableRow key={room.id} className={room.archived_at ? "opacity-60" : undefined}>
                <TableCell className="whitespace-normal">
                  <p className="font-medium">{room.name}</p>
                  <p className="text-xs text-muted-foreground">{room.room_types?.label}</p>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatPeso(room.monthly_price)}{" "}
                  <span className="text-muted-foreground">{pricingSuffix(room.pricing_type)}</span>
                </TableCell>
                <TableCell className="hidden whitespace-nowrap sm:table-cell">
                  {room.activeOccupants} / {room.capacity}
                </TableCell>
                <TableCell>
                  {room.archived_at ? <Badge variant="secondary">Archived</Badge> : <StatusBadge kind="room" status={room.status} />}
                  <p className="mt-1 text-xs text-muted-foreground sm:hidden">
                    {room.activeOccupants} of {room.capacity} filled
                  </p>
                </TableCell>
                <TableCell className="text-right">
                  <RoomRowActions
                    propertyId={id}
                    roomTypes={roomTypes}
                    room={{
                      id: room.id,
                      name: room.name,
                      archived: !!room.archived_at,
                      hasHistory: room.hasHistory,
                      activeOccupants: room.activeOccupants,
                      values: {
                        name: room.name,
                        roomTypeId: String(room.room_type_id),
                        pricingType: room.pricing_type as "per_room" | "per_bed",
                        monthlyPrice: String(room.monthly_price),
                        capacity: String(room.capacity),
                        status: room.status as "available" | "occupied" | "unavailable",
                        description: room.description ?? "",
                      },
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
