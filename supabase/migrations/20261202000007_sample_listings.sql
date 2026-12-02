-- =============================================================================
-- Abodee · Migration 7 · Sample listing flag
--
-- Fictional demonstration listings are kept on the live site (for project
-- evaluation) and must be clearly identified. `is_sample` drives a visible
-- "Sample listing" badge and makes removal a single statement:
--   delete from public.properties where is_sample;   (after removing child rows)
-- Only the database owner (SQL Editor) can set it — never landlords.
-- =============================================================================

alter table public.properties
  add column is_sample boolean not null default false;

comment on column public.properties.is_sample is
  'TRUE for fictional demonstration listings. Shown with a "Sample listing" badge. Set only via SQL.';

-- Landlords can never mark (or unmark) a listing as a sample.
create or replace function public.protect_sample_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new; -- trusted system context (SQL Editor)
  end if;
  if tg_op = 'INSERT' then
    new.is_sample := false;
  elsif new.is_sample is distinct from old.is_sample then
    raise exception 'The sample flag can only be changed by the platform owner.';
  end if;
  return new;
end;
$$;

create trigger properties_protect_sample_flag
  before insert or update on public.properties
  for each row execute function public.protect_sample_flag();

-- Fix: treat the SQL Editor (no logged-in user) as the trusted owner context,
-- like the other workflow triggers already do. Previously an SQL insert had its
-- owner overwritten with NULL, and an SQL photo insert un-published a listing.
create or replace function public.prepare_new_property()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    new.landlord_id     := (select auth.uid());
    new.status          := 'draft';
    new.is_featured     := false;
    new.moderation_note := null;
    new.submitted_at    := null;
    new.published_at    := null;
    new.archived_at     := null;
  end if;
  new.slug := public.unique_property_slug(new.name, new.id);
  return new;
end;
$$;

create or replace function public.photos_changed_send_to_review()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_property_id uuid := coalesce(new.property_id, old.property_id);
begin
  -- Admin moderation and owner (SQL) changes do not send the listing back to review.
  if (select auth.uid()) is not null and not public.is_admin() then
    update public.properties
    set status = 'pending'
    where id = v_property_id and status = 'published';
  end if;
  return null;
end;
$$;

-- Expose the flag in the public view (recreated with the extra column).
drop view public.public_property_listings;

create view public.public_property_listings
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
  p.is_sample,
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
left join lateral (
  select ph.storage_path
  from public.property_photos ph
  where ph.property_id = p.id
  order by ph.is_cover desc, ph.sort_order, ph.created_at
  limit 1
) cover on true
left join lateral (
  select
    (array_agg(r.monthly_price order by r.monthly_price))[1] as starting_price,
    (array_agg(r.pricing_type  order by r.monthly_price))[1] as starting_pricing_type,
    max(r.monthly_price)                                     as max_price
  from public.rooms r
  where r.property_id = p.id and r.archived_at is null
) price on true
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

grant select on public.public_property_listings to anon, authenticated;
