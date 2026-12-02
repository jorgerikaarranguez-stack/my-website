-- =============================================================================
-- Abodee · Migration 3 · Public listings view
--
-- One row per publicly visible property, with everything a listing card and the
-- search/filter page need. `security_invoker = true` makes the view run with the
-- CALLER's permissions, so RLS on the underlying tables still applies: anonymous
-- visitors only ever get published, non-archived properties.
-- =============================================================================

create or replace view public.public_property_listings
with (security_invoker = true)
as
select
  p.id,
  p.slug,
  p.name,
  p.description,
  p.street_address,
  p.barangay_id,
  b.name                         as barangay_name,
  p.is_featured,
  p.published_at,
  cover.storage_path             as cover_photo_path,
  price.starting_price,
  price.starting_pricing_type,
  price.max_price,
  coalesce(slots.available_rooms, 0)  as available_rooms,
  coalesce(slots.available_slots, 0)  as available_slots,
  coalesce(amen.amenity_ids, '{}')    as amenity_ids,
  coalesce(types.room_type_ids, '{}') as room_type_ids
from public.properties p
join public.barangays b on b.id = p.barangay_id

-- Cover photo (falls back to the first photo if none is marked as cover).
left join lateral (
  select ph.storage_path
  from public.property_photos ph
  where ph.property_id = p.id
  order by ph.is_cover desc, ph.sort_order, ph.created_at
  limit 1
) cover on true

-- Cheapest room (with its pricing type, for "From ₱1,500 / head") and most expensive.
left join lateral (
  select
    (array_agg(r.monthly_price order by r.monthly_price))[1] as starting_price,
    (array_agg(r.pricing_type  order by r.monthly_price))[1] as starting_pricing_type,
    max(r.monthly_price)                                     as max_price
  from public.rooms r
  where r.property_id = p.id and r.archived_at is null
) price on true

-- Availability: rooms with space, and total open slots (beds for per-bed rooms,
-- 1 for an available per-room room).
left join lateral (
  select
    count(*)::integer as available_rooms,
    sum(
      case r.pricing_type
        when 'per_bed' then greatest(r.capacity - public.room_active_occupant_count(r.id), 0)
        else 1
      end
    )::integer as available_slots
  from public.rooms r
  where r.property_id = p.id and r.archived_at is null and r.status = 'available'
) slots on true

-- Amenity and room-type ids as arrays, so the site can filter with "contains".
left join lateral (
  select array_agg(pa.amenity_id order by pa.amenity_id) as amenity_ids
  from public.property_amenities pa
  where pa.property_id = p.id
) amen on true
left join lateral (
  select array_agg(distinct r.room_type_id) as room_type_ids
  from public.rooms r
  where r.property_id = p.id and r.archived_at is null
) types on true

where p.status = 'published'
  and p.archived_at is null
  and public.is_public_property(p.id);

comment on view public.public_property_listings is
  'Published listings with derived starting price, availability, cover photo, and filter arrays. Read by the public site.';
