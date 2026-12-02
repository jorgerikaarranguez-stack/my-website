"use client";

import { FadersHorizontalIcon } from "@phosphor-icons/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { ListingFilters } from "@/components/public/listing-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SORT_OPTIONS, type ListingFilters as Filters, type SortOption } from "@/lib/validations/listings";
import type { Lookups } from "@/server/queries/listings";

type ToolbarProps = {
  total: number;
  lookups: Lookups;
  filters: Filters;
  activeFilterCount: number;
};

export function ListingsToolbar({ total, lookups, filters, activeFilterCount }: ToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);

  const changeSort = (value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value === "newest") params.delete("sort");
    else params.set("sort", value);
    params.delete("page");
    router.push(`/properties${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="font-semibold text-foreground">{total}</span> {total === 1 ? "place" : "places"} found
      </p>

      <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
        {/* Mobile / tablet: filters live in a sheet */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="lg:hidden">
              <FadersHorizontalIcon />
              Filters
              {activeFilterCount > 0 && <Badge className="ml-1">{activeFilterCount}</Badge>}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-full max-w-sm overflow-y-auto bg-background">
            <SheetHeader>
              <SheetTitle className="font-heading text-xl">Filters</SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-8">
              <ListingFilters
                lookups={lookups}
                filters={filters}
                onApplied={() => setSheetOpen(false)}
                idPrefix="mobile"
              />
            </div>
          </SheetContent>
        </Sheet>

        <Select value={filters.sort ?? "newest"} onValueChange={changeSort}>
          <SelectTrigger className="min-w-0 flex-1 sm:w-48 sm:flex-none" aria-label="Sort listings">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {(Object.keys(SORT_OPTIONS) as SortOption[]).map((key) => (
              <SelectItem key={key} value={key}>
                {SORT_OPTIONS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
