import { z } from "zod";

/**
 * Search & filter options, parsed from the URL (?q=…&barangay=…).
 * Invalid values are dropped instead of erroring, so a mistyped link still works.
 */
const optionalInt = z.coerce.number().int().positive().optional().catch(undefined);

export const SORT_OPTIONS = {
  newest: "Newest",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
} as const;

export type SortOption = keyof typeof SORT_OPTIONS;

export const listingFiltersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  barangay: optionalInt,
  type: optionalInt,
  min: optionalInt,
  max: optionalInt,
  amenities: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0)
        .slice(0, 20),
    )
    .catch([]),
  // On by default: only places with open slots. ?available=0 shows full places too.
  available: z
    .enum(["0", "1"])
    .optional()
    .transform((v) => v !== "0")
    .catch(true),
  sort: z.enum(Object.keys(SORT_OPTIONS) as [SortOption, ...SortOption[]]).optional().catch(undefined),
  page: optionalInt,
});

export type ListingFilters = z.output<typeof listingFiltersSchema>;

/** Reads Next.js searchParams (string | string[]) into a flat object. */
export function parseListingFilters(params: Record<string, string | string[] | undefined>): ListingFilters {
  const flat = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  return listingFiltersSchema.parse(flat);
}
