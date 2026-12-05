import {
  BedIcon,
  DoorOpenIcon,
  MapPinIcon,
  StarIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { PropertyImage } from "@/components/public/property-image";
import { SaveButton } from "@/components/public/save-button";
import { SampleBadge } from "@/components/public/sample-badge";
import { formatPeso, pricingSuffix, slotsLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ListingCard } from "@/server/queries/listings";

/**
 * Listing card (app style, from the owner's references): the photo sits inside
 * the card with the price on it, then the name, the barangay and fact chips.
 * The whole card is one link; it lifts a little and the photo zooms on hover.
 */
export function PropertyCard({
  listing,
  priority,
}: {
  listing: ListingCard;
  priority?: boolean;
}) {
  const href = `/properties/${listing.slug}`;
  const full = !listing.available_slots;

  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border/70 bg-card p-2 shadow-card transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted">
        <PropertyImage
          path={listing.cover_photo_path}
          alt={listing.name ?? ""}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          priority={priority}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.is_featured && (
            <span className="flex h-7 items-center gap-1.5 rounded-full bg-card px-3 text-xs font-semibold">
              <StarIcon
                weight="fill"
                className="size-3.5 text-brand"
                aria-hidden
              />{" "}
              Featured
            </span>
          )}
          {listing.is_sample && <SampleBadge className="bg-card" />}
          {full && (
            <span className="flex h-7 items-center rounded-full bg-card px-3 text-xs font-semibold text-muted-foreground">
              Fully occupied
            </span>
          )}
        </div>
        {/* Above the card-wide link, so it can be tapped on its own. */}
        <SaveButton
          overlay
          className="absolute top-2 right-2 z-10"
          place={{
            slug: listing.slug ?? "",
            name: listing.name ?? "",
            barangay: listing.barangay_name ?? "",
            photo: listing.cover_photo_path,
            price: listing.starting_price
              ? `From ${formatPeso(listing.starting_price)} ${pricingSuffix(listing.starting_pricing_type)}`
              : "Prices on request",
          }}
        />
        {/* Price on the photo, like the references' "₱18,000 / month" label. */}
        <p className="absolute bottom-3 left-3 rounded-full bg-sidebar/90 px-3.5 py-1.5 text-white supports-[backdrop-filter]:bg-sidebar/80 supports-[backdrop-filter]:backdrop-blur-md">
          {listing.starting_price ? (
            <>
              <span className="text-sm text-white/90">From </span>
              <span className="font-bold">
                {formatPeso(listing.starting_price)}
              </span>
              <span className="text-sm text-white/90">
                {" "}
                {pricingSuffix(listing.starting_pricing_type)}
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold">Prices on request</span>
          )}
        </p>
      </div>

      <div className="@container flex flex-1 flex-col gap-3 px-3 pt-4 pb-3">
        <div className="space-y-1">
          <h3 className="text-lg leading-snug font-semibold">
            {/* The link covers the whole card for an easy tap target. */}
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none after:focus-visible:ring-3 after:focus-visible:ring-ring/50"
            >
              {listing.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPinIcon className="shrink-0" aria-hidden />
            <span className="truncate">{listing.barangay_name}</span>
          </p>
        </div>

        {/* At the bottom of every card: two even chips side by side when the card is wide
            enough, otherwise stacked. Cards in one grid share a width, so they always match. */}
        <ul className="mt-auto grid grid-cols-1 justify-items-start gap-2 text-[0.875rem] @[14.5rem]:grid-cols-2 @[14.5rem]:justify-items-stretch">
          <li
            className={cn(
              "flex min-w-0 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 font-medium whitespace-nowrap",
              full
                ? "bg-muted text-muted-foreground"
                : "bg-success-muted text-success",
            )}
          >
            <BedIcon className="size-[1.125rem] shrink-0" aria-hidden />
            {slotsLabel(listing.available_slots)}
          </li>
          {!!listing.available_rooms && (
            <li className="flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-muted px-2 py-1.5 font-medium whitespace-nowrap">
              <DoorOpenIcon
                className="size-[1.125rem] shrink-0 text-olive-strong"
                aria-hidden
              />
              {listing.available_rooms}{" "}
              {listing.available_rooms === 1 ? "room" : "rooms"} free
            </li>
          )}
        </ul>
      </div>
    </article>
  );
}
