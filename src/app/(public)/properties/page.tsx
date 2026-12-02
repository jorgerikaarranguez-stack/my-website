import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ListingFilters } from "@/components/public/listing-filters";
import { ListingsToolbar } from "@/components/public/listings-toolbar";
import { Pagination } from "@/components/public/pagination";
import { PropertyCard } from "@/components/public/property-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/lib/constants";
import { parseListingFilters, type ListingFilters as Filters } from "@/lib/validations/listings";
import { getLookups, searchListings } from "@/server/queries/listings";

export const metadata: Metadata = {
  title: "Browse boarding houses",
  description: `Search boarding houses and rooms for rent in ${siteConfig.city}. Filter by barangay, price, room type, and amenities.`,
};

export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 space-y-2">
        <h1 className="font-heading text-4xl font-semibold tracking-tight">Boarding houses in {siteConfig.city}</h1>
        <p className="text-muted-foreground">Every listing is reviewed by the Abodee team before it appears here.</p>
      </header>
      {/* Search params are only known per request, so results stream in behind a boundary. */}
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function countActive(f: Filters): number {
  return [f.q, f.barangay, f.type, f.min, f.max, f.available || undefined].filter(Boolean).length + f.amenities.length;
}

async function Results({ searchParams }: { searchParams: PageProps<"/properties">["searchParams"] }) {
  const raw = await searchParams;
  const filters = parseListingFilters(raw);
  const [lookups, result] = await Promise.all([getLookups(), searchListings(filters)]);
  const active = countActive(filters);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (key !== "page" && typeof value === "string") params.set(key, value);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-lg border bg-card p-5">
          {/* key: reset the form state when the URL changes */}
          <ListingFilters key={params.toString()} lookups={lookups} filters={filters} idPrefix="desktop" />
        </div>
      </aside>

      <section aria-label="Results" className="space-y-6">
        <ListingsToolbar total={result.total} lookups={lookups} filters={filters} activeFilterCount={active} />

        {result.listings.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {result.listings.map((listing, i) => (
              <li key={listing.id}>
                <PropertyCard listing={listing} priority={i < 3} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={MagnifyingGlassIcon}
            title="No places match your filters"
            description="Try a wider price range, another barangay, or fewer amenities."
            action={
              active > 0 ? (
                <Button asChild variant="outline">
                  <Link href="/properties">Clear all filters</Link>
                </Button>
              ) : undefined
            }
          />
        )}

        <Pagination page={result.page} pageCount={result.pageCount} params={params} />
      </section>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]" aria-busy="true" aria-label="Loading listings">
      <Skeleton className="hidden h-[32rem] lg:block" />
      <div className="space-y-6">
        <Skeleton className="h-10 w-full" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/5]" />
          ))}
        </div>
      </div>
    </div>
  );
}
