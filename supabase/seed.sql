-- =============================================================================
-- Abodee · Seed data (lookup tables only — NO fake listings or users)
-- Safe to re-run: existing rows are skipped.
-- =============================================================================

-- Barangays of Mati City, Davao Oriental (26).
-- List confirmed by the project owner (local to Mati City) on 2026-12-02.
insert into public.barangays (name) values
  ('Badas'),
  ('Bobon'),
  ('Buso'),
  ('Cabuaya'),
  ('Central (Poblacion)'),
  ('Culian'),
  ('Dahican'),
  ('Danao'),
  ('Dawan'),
  ('Don Enrique Lopez'),
  ('Don Martin Marundan'),
  ('Don Salvador Lopez Sr.'),
  ('Langka'),
  ('Lawigan'),
  ('Libudon'),
  ('Luban'),
  ('Macambol'),
  ('Mamali'),
  ('Matiao'),
  ('Mayo'),
  ('Sainz'),
  ('Sanghay'),
  ('Tagabakid'),
  ('Tagbinonga'),
  ('Taguibo'),
  ('Tamisan')
on conflict (name) do nothing;

-- Room types (decision #8).
insert into public.room_types (code, label) values
  ('single',   'Single room'),
  ('shared',   'Shared room'),
  ('bedspace', 'Bedspace'),
  ('studio',   'Studio')
on conflict (code) do nothing;

-- Amenities. `icon` = Phosphor icon name used by the UI.
insert into public.amenities (name, icon) values
  ('Wi-Fi',                    'WifiHigh'),
  ('Air conditioning',         'Snowflake'),
  ('Electric fan',             'Fan'),
  ('Private CR',               'Toilet'),
  ('Shared CR',                'Shower'),
  ('Kitchen access',           'CookingPot'),
  ('Laundry area',             'WashingMachine'),
  ('Water included',           'Drop'),
  ('Electricity included',     'Lightning'),
  ('Study area',               'Desk'),
  ('CCTV',                     'SecurityCamera'),
  ('Gated / secured entrance', 'LockKey'),
  ('Motorcycle parking',       'Motorcycle'),
  ('Car parking',              'Car'),
  ('Furnished bed',            'Bed'),
  ('Personal locker / cabinet','Lockers'),
  ('Drinking water',           'DropHalf')
on conflict (name) do nothing;
