-- =============================================================================
-- Abodee · Step 9 · DELETE sample and test data (one transaction)
--
-- Removes the demo landlord and its 3 sample listings, the landlord account
-- jade@gmail.com, and every abodee.test.*@example.com account with everything
-- they own. All other accounts and listings are untouched.
--
-- Safety: it runs as ONE transaction. If any check or statement fails, it
-- stops and NOTHING is deleted. Photo files are removed separately in Storage.
-- =============================================================================
begin;

create temporary table step9_accounts on commit drop as
  select id from public.profiles
  where email like 'abodee.test.%@example.com'
     or email in ('demo.landlord@example.com', 'jade@gmail.com');

create temporary table step9_properties on commit drop as
  select id from public.properties
  where landlord_id in (select id from step9_accounts) or is_sample;

-- 0. Safety checks: stop (and delete nothing) if the list looks wrong.
do $$
begin
  if (select count(*) from step9_accounts) > 8 then
    raise exception 'Stopped: more than 8 accounts matched. Nothing was deleted.';
  end if;
  if exists (
    select 1 from public.profiles
    where id in (select id from step9_accounts)
      and role = 'admin'
      and email not like 'abodee.test.%@example.com'
  ) then
    raise exception 'Stopped: a real admin account matched. Nothing was deleted.';
  end if;
  if not exists (
    select 1 from public.profiles
    where role = 'admin' and id not in (select id from step9_accounts)
  ) then
    raise exception 'Stopped: no admin account would be left. Nothing was deleted.';
  end if;
end
$$;

-- 1. Records under those listings (children first; history tables do not cascade)
delete from public.payment_records
where occupant_id in (
  select o.id from public.occupants o join public.rooms r on r.id = o.room_id
  where r.property_id in (select id from step9_properties));

delete from public.occupants
where room_id in (select id from public.rooms where property_id in (select id from step9_properties));

delete from public.inquiries where property_id in (select id from step9_properties);
delete from public.reports   where property_id in (select id from step9_properties);

-- 2. Announcements written by the test admin
delete from public.announcements where created_by in (select id from step9_accounts);

-- 3. The listings (their rooms, photo records and amenity links go with them)
delete from public.properties where id in (select id from step9_properties);

-- 4. The accounts (their profiles go with them)
delete from auth.users where id in (select id from step9_accounts);

-- 5. Check: both numbers must be 0, and your admin account is still here
select
  (select count(*) from public.profiles
     where email like 'abodee.test.%@example.com'
        or email in ('demo.landlord@example.com', 'jade@gmail.com')) as removed_accounts_left,
  (select count(*) from public.properties where is_sample) as sample_listings_left,
  (select string_agg(email, ', ') from public.profiles where role = 'admin') as admins_kept;

commit;
