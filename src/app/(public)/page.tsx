import { CameraIcon, HouseLineIcon, MapPinIcon, StarIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";

import { HeroPhoto } from "@/components/home/hero-photo";
import { WordHighlight } from "@/components/home/word-highlight";
import { HeroSearch } from "@/components/public/hero-search";
import { PropertyCard } from "@/components/public/property-card";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeIn } from "@/components/shared/fade-in";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/constants";
import { formatPeso, pricingSuffix, slotsLabel } from "@/lib/format";
import {
  getFeaturedListings,
  getListingStats,
  getLookups,
  getRecentListings,
  type ListingCard,
} from "@/server/queries/listings";

/**
 * "Why Abodee" points. Each has a photo slot: put the photo in public/images
 * and set `photo` to its file name. Until then a clearly marked placeholder
 * shows what kind of photo belongs there.
 */
const reasons: { title: string; text: string; photo: string | null; photoSubject: string }[] = [
  {
    title: "Real prices, open slots",
    text: "Every listing shows its rooms, the monthly price per head or per room, and how many slots are still open.",
    photo: null,
    photoSubject: "A simple, clean bedspace or shared room",
  },
  {
    title: "Talk to the landlord directly",
    text: "Send a message from the listing without making an account. The landlord replies using the contact you leave.",
    photo: null,
    photoSubject: "A landlord at the front gate or common area",
  },
  {
    title: "Close to school and work",
    text: "Search by barangay or street to find a place near your campus, office, or the town center of Mati.",
    photo: null,
    photoSubject: "A street or neighborhood in Mati City",
  },
];

const faqs = [
  {
    q: "Do I need an account to inquire?",
    a: "No. Browsing and sending an inquiry are open to everyone. Only landlords and the Abodee admin have accounts.",
  },
  {
    q: "What do “per head” and “per room” mean?",
    a: "Per head means each person pays the price for a bed in a shared room. Per room means the price is for the whole room, however many people stay in it.",
  },
  {
    q: "Can I pay or reserve a room on Abodee?",
    a: "No. Abodee does not collect payments or hold reservations. Agree on the deposit, rent, and move-in date with the landlord directly.",
  },
  {
    q: "How do I know a room is still available?",
    a: "Each listing shows open rooms and slots as updated by the landlord. Availability can change quickly, so confirm with the landlord before you visit.",
  },
  {
    q: "How do I list my boarding house?",
    a: "Create a free landlord account, add your property with its rooms and photos, then submit it. The Abodee admin checks it before it appears on the site.",
  },
  {
    q: "What if a listing looks wrong or suspicious?",
    a: "Use the “Report this listing” button on the listing page. The Abodee admin reviews every report.",
  },
];

export default async function HomePage() {
  const [{ barangays, roomTypes }, featured, recent, stats] = await Promise.all([
    getLookups(),
    getFeaturedListings(3),
    getRecentListings(6),
    getListingStats(),
  ]);
  const spotlight = featured[0] ?? recent[0];
  const listings = [...featured, ...recent.filter((r) => !featured.some((f) => f.id === r.id))].slice(0, 6);

  return (
    <main>
      {/* Hero: full-width photo. The header floats on top of it as glass (see SiteHeader). */}
      <section
        data-photo-hero
        aria-labelledby="hero-title"
        className="relative -mt-16 flex min-h-[640px] items-end overflow-hidden bg-sidebar text-white sm:min-h-[700px] lg:min-h-[min(92svh,860px)]"
      >
        <HeroPhoto src="/images/hero-boarding-house.jpg" alt="A two-storey boarding house with a front gate and trees" />
        {/* Scrims keep white text readable on any part of the photo. */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/5" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />

        <div className="relative mx-auto grid w-full max-w-6xl items-end gap-10 px-4 pt-36 pb-12 sm:px-6 sm:pb-16 lg:grid-cols-[1fr_20rem] lg:pb-20">
          <FadeIn className="max-w-3xl space-y-6">
            <h1
              id="hero-title"
              className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.02em] text-balance sm:text-6xl lg:text-[4.5rem]"
            >
              Boarding houses and rooms for rent in Mati City
            </h1>
            <p className="max-w-xl text-lg text-white/90">
              Compare prices and open slots, then message the landlord directly. No account needed.
            </p>
            <div className="max-w-2xl space-y-4">
              <HeroSearch barangays={barangays} variant="glass" />
              {roomTypes.length > 0 && (
                <nav aria-label="Browse by room type">
                  <ul className="flex flex-wrap gap-2">
                    {roomTypes.map((type) => (
                      <li key={type.id}>
                        <Link
                          href={`/properties?type=${type.id}`}
                          className="flex h-10 items-center rounded-full border border-white/35 bg-sidebar/55 px-4 text-sm font-semibold text-white transition-colors hover:bg-sidebar/75 focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:outline-none supports-[backdrop-filter]:bg-white/15 supports-[backdrop-filter]:backdrop-blur-md supports-[backdrop-filter]:hover:bg-white/25"
                        >
                          {type.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
            </div>
            {stats.total > 0 && (
              <p className="text-white/90">
                {stats.total} {stats.total === 1 ? "place is" : "places are"} listed right now
                {stats.lowestPrice ? `, with rooms from ${formatPeso(stats.lowestPrice)} a month.` : "."}{" "}
                <Link
                  href="/properties"
                  className="font-semibold whitespace-nowrap text-white underline decoration-white/50 underline-offset-4 transition-[text-decoration-color] hover:decoration-white"
                >
                  See every listing
                </Link>
              </p>
            )}
          </FadeIn>

          {spotlight && (
            <FadeIn delay={0.15} className="hidden lg:block">
              <SpotlightCard listing={spotlight} featured={!!spotlight.is_featured} />
            </FadeIn>
          )}
        </div>
      </section>

      {/* Listings: the admin's featured picks first, then the newest */}
      <ListingSection
        id="listings"
        title={`Places to stay in ${siteConfig.city}`}
        description="Featured picks first, then the newest listings."
        listings={listings}
      />

      {/* Why Abodee */}
      <section aria-labelledby="why-title" className="border-y bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <h2 id="why-title" className="text-sm font-semibold text-primary">
          Why Abodee
        </h2>
        <WordHighlight
          className="mt-4 max-w-4xl text-[1.75rem] leading-[1.25] font-semibold tracking-[-0.02em] text-balance sm:text-[2.5rem]"
          text={`Every boarding house here shows its rooms, its monthly price and its open slots, so you can compare places around ${siteConfig.city} and message the landlord yourself.`}
        />
        <ul className="mt-14 grid gap-8 md:grid-cols-3">
          {reasons.map((reason) => (
            <li key={reason.title} className="space-y-4">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
                {reason.photo ? (
                  <Image
                    src={`/images/${reason.photo}`}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <PhotoPlaceholder subject={reason.photoSubject} />
                )}
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-semibold">{reason.title}</h3>
                <p className="text-muted-foreground">{reason.text}</p>
              </div>
            </li>
          ))}
        </ul>
        </div>
      </section>

      {/* FAQ + landlord call to action */}
      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-16 lg:py-24">
          <div className="space-y-8">
            <div>
              <h2 id="faq-title" className="text-3xl font-semibold tracking-[-0.02em] sm:text-[2.5rem] sm:leading-tight">
                Questions, answered
              </h2>
              <p className="mt-2 text-muted-foreground">What renters and landlords ask us most.</p>
            </div>
            <div className="rounded-3xl bg-sidebar p-7 text-sidebar-foreground">
              <h3 className="text-lg font-semibold">Own a boarding house in Mati?</h3>
              <p className="mt-1.5 text-sidebar-foreground/85">
                List your rooms for free, keep availability up to date, and receive inquiries in one dashboard.
              </p>
              <Button asChild variant="secondary" className="mt-5">
                <Link href="/register">List your property</Link>
              </Button>
            </div>
          </div>

          <Accordion type="single" collapsible className="gap-3 self-start">
            {faqs.map((faq, i) => (
              <AccordionItem key={faq.q} value={`faq-${i}`} className="surface border-b-0! px-5 not-last:border-b-0">
                <AccordionTrigger className="py-5 text-base font-semibold hover:no-underline **:data-[slot=accordion-trigger-icon]:size-5">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-base text-muted-foreground">
                  <p>{faq.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </main>
  );
}

function SectionHeading({
  id,
  title,
  description,
  viewAll,
}: {
  id: string;
  title: string;
  description: string;
  viewAll?: boolean;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-3xl font-semibold tracking-[-0.02em] sm:text-[2.5rem] sm:leading-tight">
          {title}
        </h2>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </div>
      {viewAll && (
        <Link
          href="/properties"
          className="hidden shrink-0 items-center gap-1 rounded-md font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-[text-decoration-color] hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex"
        >
          See every listing
        </Link>
      )}
    </div>
  );
}

function ListingSection({
  id,
  title,
  description,
  listings,
}: {
  id: string;
  title: string;
  description: string;
  listings: ListingCard[];
}) {
  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <SectionHeading id={`${id}-title`} title={title} description={description} viewAll={listings.length > 0} />
        {listings.length ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
            description="Boarding houses appear here as soon as they are approved. Own one in Mati? Be the first to list it."
            action={
              <Button asChild>
                <Link href="/register">List your property</Link>
              </Button>
            }
          />
        )}
      </div>
    </section>
  );
}

/** Floating glass card on the hero photo, pointing to one real listing. */
function SpotlightCard({ listing, featured }: { listing: ListingCard; featured: boolean }) {
  return (
    <article className="relative rounded-3xl border border-white/25 bg-sidebar/80 p-5 text-white shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)] supports-[backdrop-filter]:bg-white/15 supports-[backdrop-filter]:backdrop-blur-lg">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-white/90">
        {featured ? (
          <>
            <StarIcon weight="fill" aria-hidden /> Featured
          </>
        ) : (
          "Newest listing"
        )}
      </p>
      <h2 className="mt-2 text-lg leading-snug font-semibold">
        <Link
          href={`/properties/${listing.slug}`}
          className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none after:focus-visible:ring-3 after:focus-visible:ring-white/70"
        >
          {listing.name}
        </Link>
      </h2>
      <p className="mt-1 flex items-center gap-1 text-sm text-white/90">
        <MapPinIcon aria-hidden /> {listing.barangay_name}
      </p>
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/25 pt-4">
        {listing.starting_price ? (
          <p>
            <span className="text-xl font-semibold">{formatPeso(listing.starting_price)}</span>
            <span className="text-sm text-white/90"> {pricingSuffix(listing.starting_pricing_type)}</span>
          </p>
        ) : (
          <p className="text-sm text-white/90">Prices on request</p>
        )}
        <p className="text-sm text-white/90">{slotsLabel(listing.available_slots)}</p>
      </div>
    </article>
  );
}

/** Marked stand-in until a real photo is added to public/images. */
function PhotoPlaceholder({ subject }: { subject: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-input/60 bg-background p-6 text-center text-muted-foreground">
      <CameraIcon className="size-8 text-primary" aria-hidden />
      <p className="text-sm font-semibold">Photo placeholder</p>
      <p className="text-xs">{subject}</p>
    </div>
  );
}
