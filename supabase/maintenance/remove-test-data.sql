-- =============================================================================
-- Abodee · Remove automated-test data
--
-- Deletes everything owned by the fictional test accounts used during
-- development (emails like abodee.test.*@example.com) and the test messages
-- sent to sample listings. KEEPS the demo landlord, the sample listings, and
-- your real admin account.
--
-- After running this: delete the test users under Authentication → Users,
-- and their leftover photo folders under Storage → property-photos.
-- =============================================================================

-- 1. Records under the test landlords' properties (history is protected, so children first)
delete from public.payment_records
where occupant_id in (
  select o.id from public.occupants o
  join public.rooms r on r.id = o.room_id
  join public.properties p on p.id = r.property_id
  join public.profiles pr on pr.id = p.landlord_id
  where pr.email like 'abodee.test.%@example.com'
);

delete from public.occupants
where room_id in (
  select r.id from public.rooms r
  join public.properties p on p.id = r.property_id
  join public.profiles pr on pr.id = p.landlord_id
  where pr.email like 'abodee.test.%@example.com'
);

-- 2. Messages: anything sent to test properties, plus automated test messages on samples
delete from public.inquiries
where property_id in (
    select p.id from public.properties p
    join public.profiles pr on pr.id = p.landlord_id
    where pr.email like 'abodee.test.%@example.com'
  )
  or full_name in ('ZZ Automated Test', 'ZZ Live Test');

delete from public.reports
where property_id in (
    select p.id from public.properties p
    join public.profiles pr on pr.id = p.landlord_id
    where pr.email like 'abodee.test.%@example.com'
  )
  or description like 'ZZ %';

-- 3. The test properties themselves (rooms, photos and amenities are removed with them)
delete from public.properties
where landlord_id in (select id from public.profiles where email like 'abodee.test.%@example.com');

-- 4. Test announcements, if any remain
delete from public.announcements where title like 'ZZ %';

-- 5. Show the accounts to delete next (Authentication → Users) and confirm samples are intact
select
  (select string_agg(email, ', ' order by email) from public.profiles where email like 'abodee.test.%@example.com') as test_accounts_to_delete,
  (select count(*) from public.properties where is_sample) as sample_listings_kept,
  (select count(*) from public.properties p join public.profiles pr on pr.id = p.landlord_id
     where pr.email like 'abodee.test.%@example.com') as test_properties_left;
