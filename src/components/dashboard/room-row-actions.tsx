"use client";

import { ArchiveIcon, ArrowCounterClockwiseIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";

import { RoomDialog } from "@/components/dashboard/room-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { RoomInput } from "@/lib/validations/landlord";
import { archiveRoomAction, deleteRoomAction } from "@/server/actions/rooms";

type Props = {
  propertyId: string;
  roomTypes: { id: number; label: string }[];
  room: { id: string; name: string; archived: boolean; hasHistory: boolean; activeOccupants: number; values: RoomInput };
};

export function RoomRowActions({ propertyId, roomTypes, room }: Props) {
  if (room.archived) {
    return (
      <ConfirmDialog
        trigger={<Button variant="ghost" size="sm"><ArrowCounterClockwiseIcon /> Restore</Button>}
        title={`Restore ${room.name}?`}
        description="The room will appear on your listing again."
        confirmLabel="Restore"
        action={() => archiveRoomAction(room.id, false)}
        successMessage="Room restored."
      />
    );
  }

  return (
    <div className="flex justify-end gap-1">
      <RoomDialog
        propertyId={propertyId}
        roomTypes={roomTypes}
        room={{ id: room.id, values: room.values, activeOccupants: room.activeOccupants }}
        trigger={<Button variant="ghost" size="sm" aria-label={`Edit ${room.name}`}><PencilSimpleIcon /> Edit</Button>}
      />
      {room.hasHistory ? (
        <ConfirmDialog
          trigger={<Button variant="ghost" size="sm" aria-label={`Archive ${room.name}`}><ArchiveIcon /> Archive</Button>}
          title={`Archive ${room.name}?`}
          description={
            room.activeOccupants > 0
              ? "This room still has occupants. Record their move-out first."
              : "The room is hidden from your listing, but its occupant and payment history is kept."
          }
          confirmLabel="Archive"
          action={() => archiveRoomAction(room.id, true)}
          successMessage="Room archived."
        />
      ) : (
        <ConfirmDialog
          trigger={<Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Delete ${room.name}`}><TrashIcon /> Delete</Button>}
          title={`Delete ${room.name}?`}
          description="This room has no occupant or payment history, so it will be removed permanently."
          confirmLabel="Delete"
          destructive
          action={() => deleteRoomAction(room.id)}
          successMessage="Room deleted."
        />
      )}
    </div>
  );
}
