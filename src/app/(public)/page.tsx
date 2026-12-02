import {
  ArrowRightIcon,
  ChatCircleTextIcon,
  HouseLineIcon,
  MagnifyingGlassIcon,
  ScalesIcon,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";

import { HeroSearch } from "@/components/public/hero-search";
import { PropertyCard } from "@/components/public/property-card";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeIn } from "@/components/shared/fade-in";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/constants";
import { getFeaturedListings, getLookups, getRecentListings, searchListings } from "@/server/queries/listings";

const steps = [
  {
    icon: MagnifyingGlassIcon,
    title: "Search",
    text: "Look up boarding houses by name, street, or barangay — no account needed.",
  },
  {
    icon: ScalesIcon,
    title: "Compare",
    text: "Check room prices, open slots, amenities, and house rules side by side.",
  },
  {
    icon: ChatCircleTextIcon,
    title: "Inquire",
    text: "Send the landlord a message from the listing. They reply using the contact you leave.",
  },
];

export default async function HomePage() {
  const [{ barangays }, featured, recent, all] = await Promise.all([
    getLookups(),
    getFeaturedListings(3),
    getRecentListings(6),
    searchListings({ amenities: [], available: false }),
  ]);

  return (
    <main>
      {/* Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-16 lg:pb-24">
        <FadeIn className="space-y-6">
          <p className="text-sm font-medium tracking-wide text-primary uppercase">
            {siteConfig.city}, {siteConfig.province}
          </p>
          <h1 className="font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Find a room that feels like home.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Browse boarding houses and rooms for rent around {siteConfig.city}. Compare prices and open slots, then
            message the landlord directly.
          </p>
          <HeroSearch barangays={barangays} />
          <p className="text-sm text-muted-foreground">
            {all.total} {all.total === 1 ? "listing" : "listings"} available ·{" "}
            <Link href="/properties" className="font-medium text-primary underline-offset-4 hover:underline">
              Browse all
            </Link>
          </p>
        </FadeIn>

        <FadeIn delay={0.1} className="relative hidden lg:block">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted">
            <Image
              src="/sample/casa-dahican-front.svg"
              alt=""
              fill
              priority
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="absolute -bottom-6 -left-6 flex items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-[0_12px_32px_-16px_rgb(55_31_23/0.35)]">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-muted">
              <HouseLineIcon weight="duotone" className="size-5 text-brand" />
            </span>
            <div className="text-sm">
              <p className="font-semibold">Reviewed listings</p>
              <p className="text-muted-foreground">Checked before they go live</p>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <ListingSection
          title="Featured boarding houses"
          description="Hand-picked by the Abodee team."
          listings={featured}
        />
      )}

      {/* Recently added */}
      <ListingSection
        title="Recently added"
        description="The newest places to stay in Mati."
        listings={recent}
        emptyMessage
        className={featured.length > 0 ? "pt-4" : undefined}
      />

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-y bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="font-heading text-3xl font-semibold tracking-tight">How Abodee works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="space-y-3">
                <span className="flex size-12 items-center justify-center rounded-full bg-brand-muted">
                  <Icon weight="duotone" className="size-6 text-brand" />
                </span>
                <h3 className="text-lg font-semibold">
                  <span className="text-muted-foreground">{i + 1}.</span> {title}
                </h3>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Landlord call to action */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div
          className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 md:flex-row md:items-center"
        >
          <div className="max-w-xl space-y-2">
            <h2 className="font-heading text-3xl font-semibold">Own a boarding house in Mati?</h2>
            <p className="text-primary-foreground/80">
              List your rooms for free, keep availability up to date, and receive inquiries in one dashboard.
            </p>
          </div>
          <Button asChild variant="secondary" className="h-11 px-5 text-base">
            <Link href="/register">
              List your property <ArrowRightIcon />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

type ListingSectionProps = {
  title: string;
  description: string;
  listings: Awaited<ReturnType<typeof getRecentListings>>;
  emptyMessage?: boolean;
  className?: string;
};

function ListingSection({ title, description, listings, emptyMessage, className }: ListingSectionProps) {
  if (!listings.length && !emptyMessage) return null;
  return (
    <section className={`mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 ${className ?? ""}`}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-3xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-muted-foreground">{description}</p>
        </div>
        <Link
          href="/properties"
          className="hidden shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline sm:flex"
        >
          View all <ArrowRightIcon />
        </Link>
      </div>
      {listings.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <li key={listing.id}>
              <PropertyCard listing={listing} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={HouseLineIcon}
          title="No listings yet"
          description="New boarding houses appear here as soon as they're approved."
        />
      )}
    </section>
  );
}
