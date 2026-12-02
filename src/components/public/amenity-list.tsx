import { AmenityIcon } from "@/components/public/amenity-icon";

export function AmenityList({ amenities }: { amenities: { id: number; name: string; icon: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-2.5">
      {amenities.map((a) => (
        <li key={a.id} className="flex h-11 items-center gap-2.5 rounded-full border border-border/70 bg-card pr-4 pl-1.5 font-medium shadow-card">
          <span className="flex size-8 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
            <AmenityIcon name={a.icon} className="size-[1.125rem] shrink-0" />
          </span>
          {a.name}
        </li>
      ))}
    </ul>
  );
}
