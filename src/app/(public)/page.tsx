import { BedIcon, ChatCircleTextIcon, HouseLineIcon, MapPinIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { HeroDormitory } from "@/components/home/hero-dormitory";
import { HeroHeadline, HeroRise, ScrollReveal } from "@/components/home/hero-intro";
import { WordHighlight } from "@/components/home/word-highlight";
import { HeroSearch } from "@/components/public/hero-search";
import { PropertyCard } from "@/components/public/property-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/constants";
import { formatPeso } from "@/lib/format";
import {
  getFeaturedListings,
  getListingStats,
  getLookups,
  getRecentListings,
  type ListingCard,
} from "@/server/queries/listings";

/** "Why Abodee" points, each with an icon. */
const reasons: { title: string; text: string; icon: typeof BedIcon }[] = [
  {
    title: "Real prices, open slots",
    text: "Every listing shows its rooms, the monthly price per head or per room, and how many slots are still open.",
    icon: BedIcon,
  },
  {
    title: "Talk to the landlord directly",
    text: "Send a message from the listing without making an account. The landlord replies using the contact you leave.",
    icon: ChatCircleTextIcon,
  },
  {
    title: "Close to school and work",
    text: "Search by barangay or street to find a place near your campus, office, or the town center of Mati.",
    icon: MapPinIcon,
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
  // Places with open slots first; fully occupied ones stay visible (with a label) after them.
  const listings = [...featured, ...recent.filter((r) => !featured.some((f) => f.id === r.id))]
    .slice(0, 6)
    .sort((a, b) => Number(!a.available_slots) - Number(!b.available_slots));

  return (
    <main>
      {/* Hero: headline, the 3D dormitory render, then search (see HeroDormitory). */}
      <section
        aria-labelledby="hero-title"
        className="relative overflow-hidden bg-[radial-gradient(ellipse_75%_55%_at_50%_58%,#faf8f3_0%,transparent_72%)]"
      >
        <div className="relative mx-auto w-full max-w-[82rem] px-4 pt-7 pb-16 sm:px-6 lg:pb-20">
          <div className="flex flex-col items-center text-center">
            {/* Headline centred on the screen (owner's choice); z-10 keeps it above the dormitory's glow. */}
            <div className="w-full max-w-[82.5rem]">
              <div className="relative z-10 left-1/2 w-[96%] -translate-x-1/2 xl:w-[min(112%,90rem)]">
                <div className="flex justify-center">
                  <HeroHeadline
                    lines={["Find your room in", "Mati City"]}
                    className="text-[11vw] leading-[0.98] font-extrabold tracking-[-0.05em] whitespace-nowrap text-[#2f3b1f] sm:text-[clamp(2.5rem,7.6vw,7.25rem)] sm:leading-[0.95]"
                  />
                </div>
              </div>
            </div>
            <div className="mt-[clamp(0.75rem,1.6vw,1.75rem)] w-full max-w-[82.5rem]">
              <HeroDormitory />
            </div>
            <HeroRise delay={0.75} className="relative z-10 flex w-full flex-col items-center">
            <p className="mt-2 max-w-xl text-lg text-muted-foreground">
              Boarding houses and bedspaces around Mati City. Compare prices and open slots, then message the landlord directly. No account needed.
            </p>
            <div className="mt-6 w-full max-w-3xl space-y-4">
              <HeroSearch barangays={barangays} />
              {roomTypes.length > 0 && (
                <nav aria-label="Browse by room type">
                  <ul className="flex flex-wrap justify-center gap-2">
                    {roomTypes.map((type) => (
                      <li key={type.id}>
                        <Link
                          href={`/properties?type=${type.id}`}
                          className="flex h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-semibold shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
              <p className="mt-6 text-muted-foreground">
                {stats.total} {stats.total === 1 ? "place is" : "places are"} listed right now
                {stats.lowestPrice ? `, with rooms from ${formatPeso(stats.lowestPrice)} a month.` : "."}{" "}
                <Link
                  href="/properties"
                  className="font-semibold whitespace-nowrap text-primary underline decoration-primary/40 underline-offset-4 transition-[text-decoration-color] hover:decoration-primary"
                >
                  See every listing
                </Link>
              </p>
            )}
            </HeroRise>
          </div>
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
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {reasons.map((reason, i) => (
            <ScrollReveal as="li" key={reason.title} delay={i * 0.12} className="surface p-6">
              <span className="flex size-12 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
                <reason.icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{reason.title}</h3>
              <p className="mt-1.5 text-muted-foreground">{reason.text}</p>
            </ScrollReveal>
          ))}
        </ul>
        </div>
      </section>

      {/* FAQ + landlord call to action */}
      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-16 lg:py-24">
          <ScrollReveal className="space-y-8">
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
          </ScrollReveal>

          <ScrollReveal delay={0.12} className="self-start">
          <Accordion type="single" collapsible className="gap-3">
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
          </ScrollReveal>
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
        <ScrollReveal className="rounded-[2rem] border border-olive/20 bg-olive-muted/70 p-4 sm:p-6">
        <SectionHeading id={`${id}-title`} title={title} description={description} viewAll={listings.length > 0} />
        {listings.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing, i) => (
              <ScrollReveal as="li" key={listing.id} delay={0.15 + Math.min(i, 5) * 0.08}>
                <PropertyCard listing={listing} />
              </ScrollReveal>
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
        </ScrollReveal>
      </div>
    </section>
  );
}
