import { cn } from "@/lib/utils";
import type { OccupancyProperty } from "@/server/queries/landlord";

const LOOK = {
  open: { label: "Open", tile: "border-success/30 bg-success-muted", text: "text-success" },
  partly: { label: "Partly filled", tile: "border-warning/30 bg-warning-muted", text: "text-warning" },
  full: { label: "Full", tile: "border-border bg-muted", text: "text-muted-foreground" },
  closed: { label: "Not available", tile: "border-dashed border-border bg-card", text: "text-muted-foreground" },
} as const;

type Look = keyof typeof LOOK;

function lookFor(room: OccupancyProperty["rooms"][number]): Look {
  if (room.status === "unavailable") return "closed";
  if (room.status === "occupied") return "full";
  return room.current.length > 0 ? "partly" : "open";
}

/**
 * Room board: every room of a property as a coloured tile (green open,
 * amber partly filled, grey full, dashed not available). Tap a tile to jump
 * to that room's people below.
 */
export function RoomBoard({ rooms }: { rooms: OccupancyProperty["rooms"] }) {
  return (
    <div className="border-b px-5 py-4">
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8" aria-label="Room board">
        {rooms.map((room) => {
          const look = LOOK[lookFor(room)];
          return (
            <li key={room.id}>
              <a
                href={`#room-${room.id}`}
                className={cn(
                  "flex h-full flex-col rounded-2xl border p-2.5 transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:hover:translate-y-0",
                  look.tile,
                )}
              >
                <span className="truncate text-sm font-semibold">{room.name}</span>
                <span className="text-sm tabular-nums">
                  {room.current.length} of {room.capacity}
                </span>
                <span className={cn("text-xs font-medium", look.text)}>{look.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-hidden>
        {(Object.keys(LOOK) as Look[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cn("size-3 rounded border", LOOK[k].tile)} />
            {LOOK[k].label}
          </span>
        ))}
      </p>
    </div>
  );
}
