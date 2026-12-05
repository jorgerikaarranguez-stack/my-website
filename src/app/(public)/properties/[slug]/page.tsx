import {
  ArrowLeftIcon,
  BedIcon,
  ChatCircleTextIcon,
  CheckIcon,
  DoorOpenIcon,
  EnvelopeSimpleIcon,
  FacebookLogoIcon,
  MapPinIcon,
  MapTrifoldIcon,
  MoneyIcon,
  PhoneIcon,
  StarIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AmenityList } from "@/components/public/amenity-list";
import { InquiryForm } from "@/components/public/inquiry-form";
import { MobileInquiryBar } from "@/components/public/mobile-inquiry-bar";
import { PropertyGallery } from "@/components/public/property-gallery";
import { ReportDialog } from "@/components/public/report-dialog";
import { RoomList } from "@/components/public/room-list";
import { SampleBadge } from "@/components/public/sample-badge";
import { SaveButton } from "@/components/public/save-button";
import { ShareButton } from "@/components/public/share-button";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/lib/constants";
import { isIllustration, photoUrl } from "@/lib/photos";
import { formatDate, formatPeso, pricingSuffix, slotsLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  getPropertyBySlug,
  type PropertyDetail,
} from "@/server/queries/listings";

export async function generateMetadata({
  params,
}: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return { title: "Listing not found" };

  const description = property.description.slice(0, 160);
  const cover = property.photos[0]?.storage_path;
  return {
    title: property.name,
    description,
    openGraph: {
      title: `${property.name} · ${property.barangayName}, ${siteConfig.city}`,
      description,
      type: "website",
      // Real photos become the preview image; illustrations fall back to the site image.
      images:
        cover && !isIllustration(cover)
          ? [{ url: photoUrl(cover), alt: property.name }]
          : [
              {
                url: "/opengraph-image.jpg",
                width: 1200,
                height: 630,
                alt: siteConfig.name,
              },
            ],
    },
  };
}

export default function PropertyPage({
  params,
}: PageProps<"/properties/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <Link
        href="/properties"
        className="-ml-2 mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeftIcon /> All listings
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <PropertyContent params={params} />
      </Suspense>
    </main>
  );
}

async function PropertyContent({
  params,
}: {
  params: PageProps<"/properties/[slug]">["params"];
}) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const fullAddress = `${property.street_address}, ${property.barangayName}, ${siteConfig.city}, ${siteConfig.province}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;

  const s = property.summary;
  const priceLine = s?.starting_price ? (
    <p>
      <span className="text-sm text-muted-foreground">From </span>
      <span className="text-xl font-bold tracking-[-0.01em]">
        {formatPeso(s.starting_price)}
      </span>
      <span className="text-sm text-muted-foreground">
        {" "}
        {pricingSuffix(s.starting_pricing_type)} a month
      </span>
    </p>
  ) : (
    <p className="text-muted-foreground">Prices on request</p>
  );

  // Visitors only see rooms with space; full or not-available rooms stay in the landlord's dashboard.
  const openRooms = property.rooms.filter((r) => r.status === "available");
  const closedRooms = property.rooms.length - openRooms.length;

  return (
    <article className="space-y-8 pb-24 lg:pb-0">
      <header className="flex flex-col items-start gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 space-y-3">
          {(property.is_featured || property.is_sample) && (
            <div className="flex flex-wrap gap-1.5">
              {property.is_featured && (
                <Badge
                  variant="outline"
                  className="border-border bg-card text-foreground"
                >
                  <StarIcon weight="fill" className="text-brand" /> Featured
                </Badge>
              )}
              {property.is_sample && <SampleBadge />}
            </div>
          )}
          <h1 className="text-[2rem] leading-[1.1] font-bold tracking-[-0.02em] text-balance sm:text-5xl">
            {property.name}
          </h1>
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-5 shrink-0" aria-hidden />
            {property.street_address}, {property.barangayName},{" "}
            {siteConfig.city}
          </p>
          {property.updated_at && (
            <p className="text-sm text-muted-foreground">
              Listing last updated {formatDate(property.updated_at)}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <SaveButton
            place={{
              slug: property.slug,
              name: property.name,
              barangay: property.barangayName,
              photo: property.photos[0]?.storage_path ?? null,
              price: s?.starting_price
                ? `From ${formatPeso(s.starting_price)} ${pricingSuffix(s.starting_pricing_type)}`
                : "Prices on request",
            }}
          />
          <ShareButton
            path={`/properties/${property.slug}`}
            title={property.name}
          />
        </div>
      </header>

      <PropertyGallery photos={property.photos} name={property.name} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <FactTile icon={MoneyIcon} label="Starting price">
          {s?.starting_price ? (
            <>
              {formatPeso(s.starting_price)}
              <span className="text-sm font-medium text-muted-foreground">
                {" "}
                {pricingSuffix(s.starting_pricing_type)}
              </span>
            </>
          ) : (
            "On request"
          )}
        </FactTile>
        <FactTile
          icon={BedIcon}
          label="Open slots"
          highlight={!!s?.available_slots}
        >
          {s?.available_slots ?? 0}
        </FactTile>
        <FactTile
          icon={DoorOpenIcon}
          label={openRooms.length === 1 ? "Open room" : "Open rooms"}
        >
          {openRooms.length}
        </FactTile>
        <FactTile icon={MapPinIcon} label="Barangay">
          <span className="text-lg">{property.barangayName}</span>
        </FactTile>
      </dl>

      <div className="grid gap-12 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0 divide-y">
          <Section title="About this place">
            <p className="max-w-[68ch] leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
          </Section>

          <Section title="Rooms and rates">
            {property.rooms.length > 0 && openRooms.length === 0 ? (
              <p className="text-muted-foreground">
                All rooms are full right now. Send an inquiry to ask when a slot
                opens up.
              </p>
            ) : (
              <RoomList rooms={openRooms} />
            )}
            {closedRooms > 0 && openRooms.length > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                {closedRooms} more {closedRooms === 1 ? "room is" : "rooms are"}{" "}
                full or not available right now.
              </p>
            )}
          </Section>

          {property.amenities.length > 0 && (
            <Section title="What the place has">
              <AmenityList amenities={property.amenities} />
            </Section>
          )}

          {property.house_rules && (
            <Section title="House rules">
              <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {property.house_rules
                  .split("\n")
                  .map((rule) => rule.trim())
                  .filter(Boolean)
                  .map((rule) => (
                    <li key={rule} className="flex gap-3">
                      <CheckIcon
                        className="mt-1 size-[1.125rem] shrink-0 text-primary"
                        aria-hidden
                      />
                      {rule}
                    </li>
                  ))}
              </ul>
            </Section>
          )}

          <Section title="Location">
            <p>{fullAddress}</p>
            <Button asChild variant="outline" className="mt-4">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <MapTrifoldIcon /> Open in Google Maps
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          </Section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div id="inquiry" className="scroll-mt-24 overflow-hidden surface">
            <div className="border-b bg-muted/50 px-5 py-4">
              {priceLine}
              <p
                className={cn(
                  "mt-1 flex items-center gap-1.5 text-sm font-medium",
                  s?.available_slots ? "text-success" : "text-muted-foreground",
                )}
              >
                <BedIcon className="size-[1.125rem]" aria-hidden />{" "}
                {slotsLabel(s?.available_slots)}
              </p>
            </div>
            <div className="p-5">
              <h2 className="text-lg font-semibold">Send an inquiry</h2>
              <p className="mb-4 text-sm text-muted-foreground">
                No account needed. The landlord replies to the contact you
                leave.
              </p>
              <InquiryForm
                propertyId={property.id}
                propertyName={property.name}
                rooms={openRooms.map((r) => ({ id: r.id, name: r.name }))}
              />
            </div>
          </div>
          <ContactCard property={property} />
          <div className="flex justify-center">
            <ReportDialog propertyId={property.id} />
          </div>
        </aside>
      </div>

      <MobileInquiryBar price={priceLine} targetId="inquiry" />
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5 py-10 first:pt-0">
      <h2 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h2>
      {children}
    </section>
  );
}

function ContactCard({ property }: { property: PropertyDetail }) {
  const items = [
    property.contact_phone && {
      icon: PhoneIcon,
      label: `Call ${property.contact_phone}`,
      href: `tel:${property.contact_phone}`,
    },
    property.contact_phone && {
      icon: ChatCircleTextIcon,
      label: `Text ${property.contact_phone}`,
      href: `sms:${property.contact_phone}`,
    },
    property.contact_email && {
      icon: EnvelopeSimpleIcon,
      label: property.contact_email,
      href: `mailto:${property.contact_email}?subject=${encodeURIComponent(`Inquiry: ${property.name}`)}`,
    },
    property.facebook_url && {
      icon: FacebookLogoIcon,
      label: "Message on Facebook",
      href: property.facebook_url,
      external: true,
    },
  ].filter(Boolean) as {
    icon: typeof PhoneIcon;
    label: string;
    href: string;
    external?: boolean;
  }[];

  if (!items.length && !property.contact_name) return null;
  return (
    <div className="surface p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <InitialsAvatar
            name={property.contact_name || property.name}
            className="size-12"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {property.contact_name || "The landlord"}
            </p>
            <p className="text-sm text-muted-foreground">Landlord</p>
          </div>
        </div>
        <Button asChild size="sm" className="shrink-0">
          <a href="#inquiry">
            <ChatCircleTextIcon /> Message
          </a>
        </Button>
      </div>
      {items.length > 0 && (
        <ul className="mt-4 space-y-1 border-t pt-3">
          {items.map(({ icon: Icon, label, href, external }) => (
            <li key={label}>
              <a
                href={href}
                className="-mx-2 flex min-h-11 items-center gap-3 rounded-full px-2 font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
                  <Icon className="size-[1.125rem]" aria-hidden />
                </span>
                <span className="truncate">{label}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FactTile({
  icon: Icon,
  label,
  highlight,
  children,
}: {
  icon: typeof BedIcon;
  label: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    // The label (dt) comes first for screen readers; CSS order shows the value above it.
    <div className="surface flex flex-col p-4">
      <dt className="order-2 mt-1 text-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "order-1 text-xl leading-tight font-bold tracking-[-0.01em]",
          highlight && "text-success",
        )}
      >
        <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
          <Icon className="size-5" aria-hidden />
        </span>
        {children}
      </dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading listing">
      <Skeleton className="h-11 w-2/3" />
      <Skeleton className="aspect-[16/9] w-full rounded-xl" />
      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
