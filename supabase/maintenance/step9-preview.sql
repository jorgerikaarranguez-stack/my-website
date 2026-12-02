-- =============================================================================
-- Abodee · Step 9 · PREVIEW ONLY (read-only, changes nothing)
--
-- Lists everything the Step 9 cleanup would remove:
--   * the demo landlord (demo.landlord@example.com) and its 3 sample listings
--   * every development test account (abodee.test.*@example.com),
--     including the test admin, and everything they own
--   * the landlord account jade@gmail.com (owner asked to remove it)
--   * test messages and announcements
-- and, at the bottom, every account that will be KEPT.
--
-- Run it in the Supabase SQL Editor and send the result table back.
-- =============================================================================

with doomed_accounts as (
  select id, email, full_name, role
  from public.profiles
  where email like 'abodee.test.%@example.com'
     or email in ('demo.landlord@example.com', 'jade@gmail.com')
),
doomed_properties as (
  select p.id, p.name, p.status, p.is_sample, p.archived_at
  from public.properties p
  where p.landlord_id in (select id from doomed_accounts)
     or p.is_sample
)
select section, item, detail from (
  -- 1. Accounts that would be deleted
  select 1 as ord, 'DELETE account' as section, email as item,
         role || ', ' || coalesce(full_name, '') as detail
  from doomed_accounts

  union all
  -- 2. Listings that would be deleted
  select 2, 'DELETE listing', name,
         status || case when is_sample then ', sample' else '' end
                || case when archived_at is not null then ', archived' else '' end
  from doomed_properties

  union all
  -- 3. Rows linked to those listings and accounts (counts)
  select 3, 'DELETE linked rows', 'rooms',
         (select count(*) from public.rooms where property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'occupants',
         (select count(*) from public.occupants o join public.rooms r on r.id = o.room_id
          where r.property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'payment records',
         (select count(*) from public.payment_records pr join public.occupants o on o.id = pr.occupant_id
          join public.rooms r on r.id = o.room_id where r.property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'photo records',
         (select count(*) from public.property_photos where property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'amenity links',
         (select count(*) from public.property_amenities where property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'inquiries',
         (select count(*) from public.inquiries where property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'reports',
         (select count(*) from public.reports where property_id in (select id from doomed_properties))::text
  union all
  select 3, 'DELETE linked rows', 'announcements by test accounts',
         (select count(*) from public.announcements where created_by in (select id from doomed_accounts))::text

  union all
  -- 4. Photo files in Storage (removed by hand in Storage, not by SQL)
  select 4, 'DELETE storage folder', split_part(name, '/', 1),
         count(*)::text || ' files'
  from storage.objects
  where bucket_id = 'property-photos'
    and split_part(name, '/', 1) in (select id::text from doomed_accounts)
  group by split_part(name, '/', 1)

  union all
  -- 5. Accounts that will be KEPT (check that yours is here)
  select 5, 'KEEP account', email, role || ', ' || coalesce(full_name, '')
  from public.profiles
  where id not in (select id from doomed_accounts)

  union all
  -- 6. Listings that will be KEPT
  select 6, 'KEEP listing', name, status
  from public.properties
  where id not in (select id from doomed_properties)
) t
order by ord, section, item;
