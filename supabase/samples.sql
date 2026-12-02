-- =============================================================================
-- Abodee · SAMPLE DATA (fictional) — for demonstration and project evaluation
--
-- Every property here is FICTIONAL and marked is_sample = true, so the public
-- site shows a "Sample listing" badge. Occupants, payments and inquiries are
-- clearly labelled "Sample". Images are illustrations (public/sample/), not
-- photos of real places. No real phone numbers are used.
--
-- Prerequisite: a landlord account with the email below exists
-- (Supabase → Authentication → Add user). Run in the SQL Editor.
-- Re-running is safe: existing sample listings are removed first.
-- To remove all samples later, run only the "REMOVE" block at the bottom.
-- =============================================================================

do $$
declare
  v_landlord uuid;
  v_p1 uuid; v_p2 uuid; v_p3 uuid;
  v_r uuid;
  v_occ uuid;
  v_bedspace smallint := (select id from public.room_types where code = 'bedspace');
  v_single   smallint := (select id from public.room_types where code = 'single');
  v_shared   smallint := (select id from public.room_types where code = 'shared');
  v_studio   smallint := (select id from public.room_types where code = 'studio');
begin
  select id into v_landlord from public.profiles where email = 'demo.landlord@example.com';
  if v_landlord is null then
    raise exception 'Create the demo landlord account (demo.landlord@example.com) first.';
  end if;

  update public.profiles set full_name = 'Abodee Demo Landlord' where id = v_landlord;

  -- Clear previous samples (children first, because history is protected by RESTRICT).
  delete from public.payment_records where occupant_id in (
    select o.id from public.occupants o join public.rooms r on r.id = o.room_id
    join public.properties p on p.id = r.property_id where p.is_sample);
  delete from public.occupants where room_id in (
    select r.id from public.rooms r join public.properties p on p.id = r.property_id where p.is_sample);
  delete from public.inquiries where property_id in (select id from public.properties where is_sample);
  delete from public.reports where property_id in (select id from public.properties where is_sample);
  delete from public.properties where is_sample;

  -- ---------------------------------------------------------------------------
  -- Sample 1 — bedspaces near the beach (featured)
  -- ---------------------------------------------------------------------------
  insert into public.properties (landlord_id, barangay_id, name, description, street_address, house_rules,
    contact_name, contact_email, status, published_at, is_featured, is_sample)
  values (v_landlord, (select id from public.barangays where name = 'Dahican'),
    'Casa Dahican Boarding House',
    'A relaxed two-storey boarding house a short walk from the beach. Bedspaces share a clean common area, '
    || 'a kitchen with a gas stove, and a shaded porch for studying in the afternoon breeze. Water is included; '
    || 'electricity is shared equally among occupants of each room.',
    'Purok 2, along the road to the beach',
    E'Gate closes at 10:00 PM.\nNo smoking inside the house.\nVisitors allowed in the common area until 8:00 PM.\nKeep the kitchen clean after use.',
    'Abodee Demo Landlord', 'demo.landlord@example.com', 'published', now() - interval '9 days', true, true)
  returning id into v_p1;

  insert into public.rooms (property_id, room_type_id, name, description, pricing_type, monthly_price, capacity)
  values
    (v_p1, v_bedspace, 'Bedspace Room A', 'Double-deck beds with individual lockers. Window facing the garden.', 'per_bed', 1800, 4),
    (v_p1, v_bedspace, 'Bedspace Room B', 'Double-deck beds, electric fan per bed.', 'per_bed', 1800, 4),
    (v_p1, v_single,   'Single Room 1',   'Private room with a study table and its own window.', 'per_room', 3500, 1);

  insert into public.property_amenities (property_id, amenity_id)
  select v_p1, id from public.amenities
  where name in ('Wi-Fi', 'Electric fan', 'Shared CR', 'Kitchen access', 'Water included', 'CCTV', 'Personal locker / cabinet');

  insert into public.property_photos (property_id, storage_path, is_cover, sort_order) values
    (v_p1, 'sample/casa-dahican-front.svg', true, 0),
    (v_p1, 'sample/casa-dahican-room.svg', false, 1),
    (v_p1, 'sample/casa-dahican-porch.svg', false, 2);

  -- ---------------------------------------------------------------------------
  -- Sample 2 — air-conditioned student residence
  -- ---------------------------------------------------------------------------
  insert into public.properties (landlord_id, barangay_id, name, description, street_address, house_rules,
    contact_name, contact_email, status, published_at, is_sample)
  values (v_landlord, (select id from public.barangays where name = 'Matiao'),
    'Matiao Student Residences',
    'A quiet, gated residence designed for students and young professionals. Shared rooms and studios are '
    || 'air-conditioned, and there is a dedicated study hall with strong Wi-Fi. A caretaker lives on site.',
    'Block 4, Matiao residential area',
    E'Quiet hours from 9:00 PM to 6:00 AM.\nNo cooking inside the rooms; use the shared kitchen.\nOne month advance and one month deposit.',
    'Abodee Demo Landlord', 'demo.landlord@example.com', 'published', now() - interval '4 days', true)
  returning id into v_p2;

  insert into public.rooms (property_id, room_type_id, name, description, pricing_type, monthly_price, capacity)
  values
    (v_p2, v_shared, 'Room 101', 'Shared air-conditioned room for three, with individual study desks.', 'per_bed', 2500, 3),
    (v_p2, v_shared, 'Room 102', 'Shared air-conditioned room for three.', 'per_bed', 2500, 3),
    (v_p2, v_studio, 'Studio 201', 'Studio with a kitchenette and private CR, good for two.', 'per_room', 6500, 2);

  insert into public.property_amenities (property_id, amenity_id)
  select v_p2, id from public.amenities
  where name in ('Wi-Fi', 'Air conditioning', 'Study area', 'Laundry area', 'Gated / secured entrance',
                 'Motorcycle parking', 'Drinking water', 'Furnished bed');

  insert into public.property_photos (property_id, storage_path, is_cover, sort_order) values
    (v_p2, 'sample/matiao-residences-front.svg', true, 0),
    (v_p2, 'sample/matiao-residences-study.svg', false, 1),
    (v_p2, 'sample/matiao-residences-room.svg', false, 2);

  -- ---------------------------------------------------------------------------
  -- Sample 3 — private rooms in the city proper
  -- ---------------------------------------------------------------------------
  insert into public.properties (landlord_id, barangay_id, name, description, street_address, house_rules,
    contact_name, contact_email, status, published_at, is_sample)
  values (v_landlord, (select id from public.barangays where name = 'Central (Poblacion)'),
    'Poblacion Garden Rooms',
    'Private single rooms around a small garden in the city proper, close to shops, eateries and public transport. '
    || 'Every room has its own CR. Ideal for working professionals who want privacy.',
    'Near the public market, Central',
    E'No pets.\nGuests must register with the caretaker.\nRent is due every 5th of the month.',
    'Abodee Demo Landlord', 'demo.landlord@example.com', 'published', now() - interval '1 day', true)
  returning id into v_p3;

  insert into public.rooms (property_id, room_type_id, name, description, pricing_type, monthly_price, capacity)
  values
    (v_p3, v_single, 'Garden Room 1', 'Single room with private CR, opening onto the garden.', 'per_room', 4200, 1),
    (v_p3, v_single, 'Garden Room 2', 'Single room with private CR and a larger window.', 'per_room', 4500, 1),
    (v_p3, v_single, 'Garden Room 3', 'Corner single room with private CR.', 'per_room', 4500, 1);

  insert into public.property_amenities (property_id, amenity_id)
  select v_p3, id from public.amenities
  where name in ('Wi-Fi', 'Private CR', 'Electric fan', 'Electricity included', 'Water included', 'Car parking');

  insert into public.property_photos (property_id, storage_path, is_cover, sort_order) values
    (v_p3, 'sample/poblacion-garden-front.svg', true, 0),
    (v_p3, 'sample/poblacion-garden-room.svg', false, 1);

  -- ---------------------------------------------------------------------------
  -- Sample private records (visible only to the demo landlord and admins)
  -- ---------------------------------------------------------------------------
  select id into v_r from public.rooms where property_id = v_p3 and name = 'Garden Room 1';
  insert into public.occupants (room_id, full_name, notes, move_in_date)
  values (v_r, 'Sample Occupant One', 'Fictional record for demonstration.', current_date - 60)
  returning id into v_occ;  -- room becomes "occupied" automatically
  insert into public.payment_records (occupant_id, amount, period_start, period_end, status, payment_date, notes) values
    (v_occ, 4200, date_trunc('month', current_date - interval '1 month')::date,
                  (date_trunc('month', current_date) - interval '1 day')::date, 'paid',
                  (date_trunc('month', current_date - interval '1 month') + interval '4 days')::date, 'Sample record'),
    (v_occ, 4200, date_trunc('month', current_date)::date,
                  (date_trunc('month', current_date) + interval '1 month - 1 day')::date, 'pending', null, 'Sample record');

  select id into v_r from public.rooms where property_id = v_p1 and name = 'Bedspace Room A';
  insert into public.occupants (room_id, full_name, notes, move_in_date) values
    (v_r, 'Sample Occupant Two', 'Fictional record for demonstration.', current_date - 30),
    (v_r, 'Sample Occupant Three', 'Fictional record for demonstration.', current_date - 20);

  insert into public.inquiries (property_id, room_id, full_name, email, message, status) values
    (v_p1, (select id from public.rooms where property_id = v_p1 and name = 'Single Room 1'),
     'Sample Visitor', 'sample.visitor@example.com',
     'Hello! Is the single room still available next month? I am a student. (Sample inquiry)', 'new'),
    (v_p2, null, 'Sample Visitor Two', 'sample.visitor2@example.com',
     'Can two friends share a studio, and is there a curfew? (Sample inquiry)', 'new');
end $$;

-- =============================================================================
-- REMOVE ALL SAMPLES (run this block on its own when you no longer need them)
-- =============================================================================
-- delete from public.payment_records where occupant_id in (select o.id from public.occupants o join public.rooms r on r.id = o.room_id join public.properties p on p.id = r.property_id where p.is_sample);
-- delete from public.occupants where room_id in (select r.id from public.rooms r join public.properties p on p.id = r.property_id where p.is_sample);
-- delete from public.inquiries where property_id in (select id from public.properties where is_sample);
-- delete from public.reports where property_id in (select id from public.properties where is_sample);
-- delete from public.properties where is_sample;
