import { BedIcon, UsersIcon } from "@phosphor-icons/react/ssr";

import { Badge } from "@/components/ui/badge";
import { formatPeso, pricingSuffix } from "@/lib/format";

export type RoomListItem = {
  id: string;
  name: string;
  description: string | null;
  pricing_type: string;
  monthly_price: number;
  capacity: number;
  status: string;
  room_types: { label: string } | null;
};

/** Rooms with prices, capacity, and availability (public listing + admin review). */
const STATUS_BADGE = {
  available: { label: "Available", variant: "success" },
  occupied: { label: "Full", variant: "secondary" },
  unavailable: { label: "Unavailable", variant: "secondary" },
} as const;

export function RoomList({ rooms }: { rooms: RoomListItem[] }) {
  if (!rooms.length) {
    return <p className="text-muted-foreground">The landlord hasn&apos;t added rooms yet. Send an inquiry to ask.</p>;
  }
  return (
    <ul className="divide-y surface">
      {rooms.map((room) => {
        const status = STATUS_BADGE[room.status as keyof typeof STATUS_BADGE] ?? STATUS_BADGE.unavailable;
        return (
          <li key={room.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
              <BedIcon className="size-[1.375rem]" aria-hidden />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold">{room.name}</h3>
                <Badge variant={status.variant}>
                  <span aria-hidden className="size-1.5 rounded-full bg-current" />
                  {status.label}
                </Badge>
              </div>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <BedIcon aria-hidden /> {room.room_types?.label}
                </span>
                <span className="flex items-center gap-1">
                  <UsersIcon aria-hidden /> Up to {room.capacity} {room.capacity === 1 ? "person" : "people"}
                </span>
              </p>
              {room.description && <p className="pt-1 text-foreground/85">{room.description}</p>}
            </div>
            </div>
            <p className="shrink-0 pl-15 sm:pl-0 sm:text-right">
              <span className="text-xl font-bold tracking-[-0.01em]">{formatPeso(room.monthly_price)}</span>
              <span className="text-sm text-muted-foreground"> {pricingSuffix(room.pricing_type)} a month</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

