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
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <PropertyImage
          path={listing.cover_photo_path}
          alt={`${listing.name}`}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          priority={priority}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.is_featured && (
            <Badge variant="outline" className="border-transparent bg-card text-foreground">
              <StarIcon weight="fill" className="text-brand" /> Featured
            </Badge>
          )}
          {listing.is_sample && <SampleBadge className="bg-card" />}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="space-y-1">
          <h3 className="text-lg leading-snug font-semibold">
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
            <p className="whitespace-nowrap">
              <span className="text-sm text-muted-foreground">From </span>
              <span className="text-xl font-bold tracking-[-0.01em]">{formatPeso(listing.starting_price)}</span>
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
