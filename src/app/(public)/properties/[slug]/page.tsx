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
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AmenityList } from "@/components/public/amenity-list";
import { InquiryForm } from "@/components/public/inquiry-form";
import { PropertyGallery } from "@/components/public/property-gallery";
import { ReportDialog } from "@/components/public/report-dialog";
import { RoomList } from "@/components/public/room-list";
import { SampleBadge } from "@/components/public/sample-badge";
import { ShareButton } from "@/components/public/share-button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/lib/constants";
import { isIllustration, photoUrl } from "@/lib/photos";
import { formatPeso, pricingSuffix, slotsLabel } from "@/lib/format";
import { getPropertyBySlug, type PropertyDetail } from "@/server/queries/listings";

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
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
          : [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: siteConfig.name }],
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
              <AmenityList amenities={property.amenities} />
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
      <Skeleton className="h-11 w-2/3" />
      <Skeleton className="aspect-[16/9] w-full rounded-xl" />
      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
