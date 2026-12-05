import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { compareRoomNames } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import type { ListingFilters } from "@/lib/validations/listings";

/**
 * Public read queries. They use the cookie-less public client (acts as an
 * anonymous visitor, limited by RLS), which makes them safe to cache with
 * "use cache". Phase 5/6 mutations invalidate the `listings` tag.
 */
export const LISTINGS_TAG = "listings";
export const PAGE_SIZE = 12;

const LISTING_CARD_COLUMNS =
  "id, slug, name, street_address, barangay_name, is_featured, is_sample, published_at, cover_photo_path, starting_price, starting_pricing_type, available_rooms, available_slots" as const;

export async function getLookups() {
  "use cache";
  cacheLife("hours");
  cacheTag("lookups");

  const supabase = createPublicClient();
  const [barangays, roomTypes, amenities] = await Promise.all([
    supabase.from("barangays").select("id, name").order("name"),
    supabase.from("room_types").select("id, code, label").order("id"),
    supabase.from("amenities").select("id, name, icon").order("name"),
  ]);
  const error = barangays.error ?? roomTypes.error ?? amenities.error;
  if (error) throw new Error(`Failed to load lookups: ${error.message}`);

  return { barangays: barangays.data ?? [], roomTypes: roomTypes.data ?? [], amenities: amenities.data ?? [] };
}

export type Lookups = Awaited<ReturnType<typeof getLookups>>;

export async function getFeaturedListings(limit = 6) {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG);

  const { data, error } = await createPublicClient()
    .from("public_property_listings")
    .select(LISTING_CARD_COLUMNS)
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load featured listings: ${error.message}`);
  return data ?? [];
}

export async function getRecentListings(limit = 6) {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG);

  const { data, error } = await createPublicClient()
    .from("public_property_listings")
    .select(LISTING_CARD_COLUMNS)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load recent listings: ${error.message}`);
  return data ?? [];
}

/** Live numbers for the homepage hero: how many listings are public, and the lowest starting price. */
export async function getListingStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG);

  const { data, count, error } = await createPublicClient()
    .from("public_property_listings")
    .select("starting_price", { count: "exact" });
  if (error) throw new Error(`Failed to load listing stats: ${error.message}`);
  const prices = (data ?? []).map((row) => row.starting_price).filter((p): p is number => typeof p === "number" && p > 0);
  return { total: count ?? 0, lowestPrice: prices.length ? Math.min(...prices) : null };
}

export type ListingCard = Awaited<ReturnType<typeof getRecentListings>>[number];

/** Strips characters that have meaning in PostgREST filter syntax. */
function sanitizeSearch(q: string): string {
  return q.replace(/[%,()*\\:"']/g, " ").replace(/\s+/g, " ").trim();
}

export async function searchListings(filters: ListingFilters) {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG);

  const page = filters.page ?? 1;
  let query = createPublicClient()
    .from("public_property_listings")
    .select(LISTING_CARD_COLUMNS, { count: "exact" });

  const q = filters.q ? sanitizeSearch(filters.q) : "";
  if (q) {
    query = query.or(`name.ilike.%${q}%,barangay_name.ilike.%${q}%,street_address.ilike.%${q}%`);
  }
  if (filters.barangay) query = query.eq("barangay_id", filters.barangay);
  if (filters.type) query = query.contains("room_type_ids", [filters.type]);
  if (filters.amenities.length) query = query.contains("amenity_ids", filters.amenities);
  if (filters.available) query = query.gt("available_slots", 0);
  // A property matches a price range when at least part of its price range overlaps it.
  if (filters.min) query = query.gte("max_price", filters.min);
  if (filters.max) query = query.lte("starting_price", filters.max);

  switch (filters.sort) {
    case "price_asc":
      query = query.order("starting_price", { ascending: true, nullsFirst: false });
      break;
    case "price_desc":
      query = query.order("starting_price", { ascending: false, nullsFirst: false });
      break;
    default:
      query = query.order("published_at", { ascending: false });
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error(`Failed to search listings: ${error.message}`);

  return { listings: data ?? [], total: count ?? 0, page, pageCount: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)) };
}

export async function getPropertyBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG, `property:${slug}`);

  const supabase = createPublicClient();
  const { data: property, error } = await supabase
    .from("properties")
    .select(
      `id, slug, name, description, street_address, house_rules,
       contact_name, contact_phone, contact_email, facebook_url,
       is_featured, is_sample, published_at, updated_at,
       barangays ( name ),
       rooms ( id, name, description, pricing_type, monthly_price, capacity, status, room_types ( label ) ),
       property_photos ( id, storage_path, is_cover, sort_order ),
       property_amenities ( amenities ( id, name, icon ) )`,
    )
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`Failed to load property: ${error.message}`);
  if (!property) return null;

  const { data: summary } = await supabase
    .from("public_property_listings")
    .select("starting_price, starting_pricing_type, available_slots, available_rooms")
    .eq("id", property.id)
    .maybeSingle();

  return {
    ...property,
    barangayName: property.barangays?.name ?? "",
    rooms: [...property.rooms].sort((a, b) => a.monthly_price - b.monthly_price || compareRoomNames(a.name, b.name)),
    photos: [...property.property_photos].sort(
      (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    ),
    amenities: property.property_amenities
      .map((pa) => pa.amenities)
      .filter((a): a is NonNullable<typeof a> => a !== null)
      .sort((a, b) => a.name.localeCompare(b.name)),
    summary,
  };
}

export type PropertyDetail = NonNullable<Awaited<ReturnType<typeof getPropertyBySlug>>>;
