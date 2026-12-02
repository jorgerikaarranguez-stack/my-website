import { AmenityIcon } from "@/components/public/amenity-icon";

export function AmenityList({ amenities }: { amenities: { id: number; name: string; icon: string }[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {amenities.map((a) => (
        <li key={a.id} className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-md bg-brand-muted">
            <AmenityIcon name={a.icon} className="size-5 text-brand" />
          </span>
          {a.name}
        </li>
      ))}
    </ul>
  );
}
