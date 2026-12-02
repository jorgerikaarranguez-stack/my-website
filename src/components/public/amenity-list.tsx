import { AmenityIcon } from "@/components/public/amenity-icon";

export function AmenityList({ amenities }: { amenities: { id: number; name: string; icon: string }[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
      {amenities.map((a) => (
        <li key={a.id} className="flex items-center gap-3">
          <AmenityIcon name={a.icon} className="size-6 shrink-0 text-primary" />
          {a.name}
        </li>
      ))}
    </ul>
  );
}
