import { BedIcon, MapPinIcon, StarIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { PropertyImage } from "@/components/public/property-image";
import { SampleBadge } from "@/components/public/sample-badge";
import { Badge } from "@/components/ui/badge";
import { formatPeso, pricingSuffix, slotsLabel } from "@/lib/format";
import type { ListingCard } from "@/server/queries/listings";

export function PropertyCard({ listing, priority }: { listing: ListingCard; priority?: boolean }) {
  const href = `/properties/${listing.slug}`;
  const full = !listing.available_slots;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-[0_8px_24px_-12px_rgb(55_31_23/0.25)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <PropertyImage
          path={listing.cover_photo_path}
          alt={`${listing.name}`}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          priority={priority}
          className="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.is_featured && (
            <Badge variant="brand" className="bg-card/95">
              <StarIcon weight="fill" className="text-brand" /> Featured
            </Badge>
          )}
          {listing.is_sample && <SampleBadge className="bg-card/95" />}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <h3 className="leading-snug font-semibold">
            {/* The link covers the whole card for an easy tap target. */}
            <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:rounded-lg after:focus-visible:ring-3 after:focus-visible:ring-ring/50">
              {listing.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPinIcon className="shrink-0" aria-hidden />
            <span className="truncate">{listing.barangay_name}</span>
          </p>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          {listing.starting_price ? (
            <p className="whitespace-nowrap text-primary">
              <span className="text-xs text-muted-foreground">From </span>
              <span className="text-lg font-semibold">{formatPeso(listing.starting_price)}</span>
              <span className="text-sm text-muted-foreground"> {pricingSuffix(listing.starting_pricing_type)}</span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Prices on request</p>
          )}
          <p className={`flex shrink-0 items-center gap-1 text-sm ${full ? "text-muted-foreground" : "text-success"}`}>
            <BedIcon aria-hidden />
            {slotsLabel(listing.available_slots)}
          </p>
        </div>
      </div>
    </article>
  );
}
