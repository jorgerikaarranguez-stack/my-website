import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  BedIcon,
  EnvelopeSimpleIcon,
  FacebookLogoIcon,
  MapPinIcon,
  PhoneIcon,
  StarIcon,
  UserIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AmenityIcon } from "@/components/public/amenity-icon";
import { InquiryForm } from "@/components/public/inquiry-form";
import { PropertyGallery } from "@/components/public/property-gallery";
import { ReportDialog } from "@/components/public/report-dialog";
import { SampleBadge } from "@/components/public/sample-badge";
import { ShareButton } from "@/components/public/share-button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/lib/constants";
import { formatPeso, pricingSuffix, slotsLabel } from "@/lib/format";
import { getPropertyBySlug, type PropertyDetail } from "@/server/queries/listings";

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return { title: "Listing not found" };

  const description = property.description.slice(0, 160);
  return {
    title: property.name,
    description,
    openGraph: {
      title: `${property.name} · ${property.barangayName}, ${siteConfig.city}`,
      description,
      type: "website",
    },
  };
}

export default function PropertyPage({ params }: PageProps<"/properties/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <Link
        href="/properties"
        className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon /> All listings
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <PropertyContent params={params} />
      </Suspense>
    </main>
  );
}

async function PropertyContent({ params }: { params: PageProps<"/properties/[slug]">["params"] }) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const fullAddress = `${property.street_address}, ${property.barangayName}, ${siteConfig.city}, ${siteConfig.province}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;

  return (
    <article className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {property.is_featured && (
              <Badge variant="brand">
                <StarIcon weight="fill" className="text-brand" /> Featured
              </Badge>
            )}
            {property.is_sample && <SampleBadge />}
          </div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{property.name}</h1>
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="shrink-0" aria-hidden />
            {property.street_address}, {property.barangayName}, {siteConfig.city}
          </p>
        </div>
        <ShareButton path={`/properties/${property.slug}`} title={property.name} />
      </header>

      <PropertyGallery photos={property.photos} name={property.name} />

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          <Section title="About this place">
            <p className="leading-relaxed whitespace-pre-line text-foreground/90">{property.description}</p>
          </Section>

          <Section title="Rooms and rates">
            <RoomList rooms={property.rooms} />
          </Section>

          {property.amenities.length > 0 && (
            <Section title="Amenities">
              <ul className="grid gap-3 sm:grid-cols-2">
                {property.amenities.map((a) => (
                  <li key={a.id} className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-md bg-brand-muted">
                      <AmenityIcon name={a.icon} className="size-5 text-brand" />
                    </span>
                    {a.name}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {property.house_rules && (
            <Section title="House rules">
              <ul className="space-y-2">
                {property.house_rules
                  .split("\n")
                  .map((rule) => rule.trim())
                  .filter(Boolean)
                  .map((rule) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                      {rule}
                    </li>
                  ))}
              </ul>
            </Section>
          )}

          <Section title="Location">
            <p className="text-foreground/90">{fullAddress}</p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              Open in Google Maps <ArrowSquareOutIcon />
            </a>
          </Section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <PriceSummary property={property} />
          <ContactCard property={property} />
          <div className="rounded-lg border bg-card p-5">
            <h2 className="text-lg font-semibold">Send an inquiry</h2>
            <p className="mb-4 text-sm text-muted-foreground">No account needed.</p>
            <InquiryForm
              propertyId={property.id}
              propertyName={property.name}
              rooms={property.rooms.map((r) => ({ id: r.id, name: r.name }))}
            />
          </div>
          <div className="flex justify-center">
            <ReportDialog propertyId={property.id} />
          </div>
        </aside>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t pt-8 first:border-t-0 first:pt-0">
      <h2 className="font-heading text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const STATUS_BADGE = {
  available: { label: "Available", variant: "success" },
  occupied: { label: "Full", variant: "secondary" },
  unavailable: { label: "Unavailable", variant: "secondary" },
} as const;

function RoomList({ rooms }: { rooms: PropertyDetail["rooms"] }) {
  if (!rooms.length) {
    return <p className="text-muted-foreground">The landlord hasn&apos;t added rooms yet. Send an inquiry to ask.</p>;
  }
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {rooms.map((room) => {
        const status = STATUS_BADGE[room.status as keyof typeof STATUS_BADGE] ?? STATUS_BADGE.unavailable;
        return (
          <li key={room.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{room.name}</h3>
                <Badge variant={status.variant}>{status.label}</Badge>
              </div>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <BedIcon aria-hidden /> {room.room_types?.label}
                </span>
                <span className="flex items-center gap-1">
                  <UsersIcon aria-hidden /> Up to {room.capacity} {room.capacity === 1 ? "person" : "people"}
                </span>
              </p>
              {room.description && <p className="text-sm text-foreground/80">{room.description}</p>}
            </div>
            <p className="shrink-0 text-primary sm:text-right">
              <span className="text-lg font-semibold">{formatPeso(room.monthly_price)}</span>
              <span className="text-sm text-muted-foreground"> {pricingSuffix(room.pricing_type)} / month</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function PriceSummary({ property }: { property: PropertyDetail }) {
  const s = property.summary;
  return (
    <div className="rounded-lg border bg-card p-5">
      {s?.starting_price ? (
        <p className="text-primary">
          <span className="text-sm text-muted-foreground">From </span>
          <span className="text-3xl font-semibold">{formatPeso(s.starting_price)}</span>
          <span className="text-muted-foreground"> {pricingSuffix(s.starting_pricing_type)} / month</span>
        </p>
      ) : (
        <p className="text-muted-foreground">Prices on request</p>
      )}
      <p className={`mt-2 flex items-center gap-1.5 text-sm font-medium ${s?.available_slots ? "text-success" : "text-muted-foreground"}`}>
        <BedIcon aria-hidden /> {slotsLabel(s?.available_slots)}
      </p>
    </div>
  );
}

function ContactCard({ property }: { property: PropertyDetail }) {
  const items = [
    property.contact_name && { icon: UserIcon, label: property.contact_name },
    property.contact_phone && { icon: PhoneIcon, label: property.contact_phone, href: `tel:${property.contact_phone}` },
    property.contact_email && {
      icon: EnvelopeSimpleIcon,
      label: property.contact_email,
      href: `mailto:${property.contact_email}?subject=${encodeURIComponent(`Inquiry: ${property.name}`)}`,
    },
    property.facebook_url && { icon: FacebookLogoIcon, label: "Message on Facebook", href: property.facebook_url, external: true },
  ].filter(Boolean) as { icon: typeof UserIcon; label: string; href?: string; external?: boolean }[];

  if (!items.length) return null;
  return (
    <div className="rounded-lg border bg-card p-5">
      <h2 className="mb-3 text-lg font-semibold">Contact the landlord</h2>
      <ul className="space-y-2.5 text-sm">
        {items.map(({ icon: Icon, label, href, external }) => (
          <li key={label} className="flex items-center gap-2.5">
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {href ? (
              <a
                href={href}
                className="truncate font-medium text-primary hover:underline"
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {label}
              </a>
            ) : (
              <span className="truncate">{label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading listing">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="aspect-[16/9] w-full rounded-xl" />
      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
