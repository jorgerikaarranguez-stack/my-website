-- =============================================================================
-- Abodee · Migration 1 · Core schema
-- Tables, keys, relationships, constraints, and indexes.
-- Business rules that need logic (triggers) live in migration 2; security (RLS)
-- lives in migration 4.
-- =============================================================================

-- Shared helper: keep updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles — one row per authenticated user (admin or landlord)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  -- Copy of auth.users.email kept in sync by a trigger (migration 2), so admins
  -- can list landlords without being granted access to the private auth schema.
  email       text not null,
  full_name   text not null check (char_length(btrim(full_name)) between 2 and 100),
  phone       text check (phone ~ '^(\+639|09)\d{9}$'),
  role        text not null default 'landlord' check (role in ('admin', 'landlord')),
  status      text not null default 'active' check (status in ('active', 'suspended')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'Application profile and role for each auth user. Role is never taken from the browser.';

-- -----------------------------------------------------------------------------
-- 2–4. Lookup tables
-- -----------------------------------------------------------------------------
create table public.barangays (
  id    smallint generated always as identity primary key,
  name  text not null unique check (char_length(btrim(name)) between 2 and 80)
);

comment on table public.barangays is 'Barangays of Mati City, Davao Oriental (the only city Abodee covers).';

create table public.room_types (
  id     smallint generated always as identity primary key,
  code   text not null unique check (code ~ '^[a-z_]{2,30}$'),
  label  text not null unique check (char_length(btrim(label)) between 2 and 50)
);

create table public.amenities (
  id    smallint generated always as identity primary key,
  name  text not null unique check (char_length(btrim(name)) between 2 and 60),
  icon  text not null default 'Check' -- Phosphor icon name used by the UI
);

-- -----------------------------------------------------------------------------
-- 5. properties — boarding houses
-- -----------------------------------------------------------------------------
create table public.properties (
  id               uuid primary key default gen_random_uuid(),
  landlord_id      uuid not null references public.profiles (id) on delete restrict,
  barangay_id      smallint not null references public.barangays (id) on delete restrict,
  name             text not null check (char_length(btrim(name)) between 3 and 120),
  -- Generated from the name by a trigger; frozen once first published.
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description      text not null check (char_length(btrim(description)) between 20 and 5000),
  street_address   text not null check (char_length(btrim(street_address)) between 3 and 200),
  house_rules      text check (char_length(house_rules) <= 3000),

  -- Public contact details chosen by the landlord for THIS listing (decision #9).
  contact_name     text check (char_length(contact_name) <= 100),
  contact_phone    text check (contact_phone ~ '^(\+639|09)\d{9}$'),
  contact_email    text check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 254),
  facebook_url     text check (facebook_url ~* '^https://(www\.|m\.)?(facebook\.com|fb\.com|m\.me)/.+' and char_length(facebook_url) <= 300),

  status           text not null default 'draft'
                   check (status in ('draft', 'pending', 'published', 'rejected', 'suspended')),
  moderation_note  text check (char_length(moderation_note) <= 1000),
  is_featured      boolean not null default false,

  submitted_at     timestamptz,
  published_at     timestamptz,  -- first time the listing went public
  archived_at      timestamptz,  -- soft delete (decision #6)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  -- A rejection or suspension must always explain why (decision #15).
  constraint properties_moderation_note_required check (
    status not in ('rejected', 'suspended') or nullif(btrim(moderation_note), '') is not null
  ),
  -- Only live listings can be featured (decision #5).
  constraint properties_featured_must_be_published check (
    not is_featured or (status = 'published' and archived_at is null)
  )
);

create index properties_landlord_id_idx on public.properties (landlord_id);
create index properties_barangay_id_idx on public.properties (barangay_id);
create index properties_public_idx on public.properties (status, published_at desc) where archived_at is null;

-- -----------------------------------------------------------------------------
-- 6. property_photos
-- -----------------------------------------------------------------------------
create table public.property_photos (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid not null references public.properties (id) on delete cascade,
  -- Path inside the "property-photos" bucket: {landlord_id}/{property_id}/{file}
  storage_path  text not null unique,
  is_cover      boolean not null default false,
  sort_order    smallint not null default 0 check (sort_order >= 0),
  created_at    timestamptz not null default now()
);

create index property_photos_property_id_idx on public.property_photos (property_id, sort_order);
-- At most one cover photo per property.
create unique index property_photos_one_cover_idx on public.property_photos (property_id) where is_cover;

-- -----------------------------------------------------------------------------
-- 7. property_amenities — junction table (many-to-many)
-- -----------------------------------------------------------------------------
create table public.property_amenities (
  property_id  uuid not null references public.properties (id) on delete cascade,
  amenity_id   smallint not null references public.amenities (id) on delete restrict,
  primary key (property_id, amenity_id)
);

create index property_amenities_amenity_id_idx on public.property_amenities (amenity_id);

-- -----------------------------------------------------------------------------
-- 8. rooms
-- -----------------------------------------------------------------------------
create table public.rooms (
  id             uuid primary key default gen_random_uuid(),
  property_id    uuid not null references public.properties (id) on delete cascade,
  room_type_id   smallint not null references public.room_types (id) on delete restrict,
  name           text not null check (char_length(btrim(name)) between 1 and 60),
  description    text check (char_length(description) <= 1000),
  pricing_type   text not null check (pricing_type in ('per_room', 'per_bed')),
  monthly_price  numeric(10, 2) not null check (monthly_price > 0 and monthly_price < 1000000),
  capacity       smallint not null check (capacity between 1 and 20),
  status         text not null default 'available'
                 check (status in ('available', 'occupied', 'unavailable')),
  archived_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index rooms_property_id_idx on public.rooms (property_id);
create index rooms_room_type_id_idx on public.rooms (room_type_id);
-- Room names are unique within a property (archived rooms don't block reuse).
create unique index rooms_unique_name_per_property_idx
  on public.rooms (property_id, lower(name)) where archived_at is null;

-- -----------------------------------------------------------------------------
-- 9. occupants — people living in a room (records only, never accounts)
-- -----------------------------------------------------------------------------
create table public.occupants (
  id              uuid primary key default gen_random_uuid(),
  room_id         uuid not null references public.rooms (id) on delete restrict,
  full_name       text not null check (char_length(btrim(full_name)) between 2 and 100),
  contact_phone   text check (contact_phone ~ '^(\+639|09)\d{9}$'),
  notes           text check (char_length(notes) <= 500),
  move_in_date    date not null,
  move_out_date   date,  -- NULL = currently living there
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint occupants_move_out_after_move_in check (move_out_date is null or move_out_date >= move_in_date)
);

create index occupants_room_id_idx on public.occupants (room_id);
create index occupants_active_idx on public.occupants (room_id) where move_out_date is null;

-- -----------------------------------------------------------------------------
-- 10. payment_records — internal rent records (NOT an online payment gateway)
-- -----------------------------------------------------------------------------
create table public.payment_records (
  id            uuid primary key default gen_random_uuid(),
  -- The room is derived through the occupant (3NF: no room_id stored here).
  occupant_id   uuid not null references public.occupants (id) on delete restrict,
  amount        numeric(10, 2) not null check (amount > 0 and amount < 1000000),
  period_start  date not null,
  period_end    date not null,
  status        text not null default 'pending' check (status in ('paid', 'pending', 'overdue')),
  payment_date  date,
  notes         text check (char_length(notes) <= 500),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint payment_records_period_valid check (period_end >= period_start),
  constraint payment_records_paid_needs_date check (status <> 'paid' or payment_date is not null)
);

create index payment_records_occupant_id_idx on public.payment_records (occupant_id, period_start desc);
create index payment_records_status_idx on public.payment_records (status);

-- -----------------------------------------------------------------------------
-- 11. inquiries — messages from public visitors
-- -----------------------------------------------------------------------------
create table public.inquiries (
  id           uuid primary key default gen_random_uuid(),
  property_id  uuid not null references public.properties (id) on delete restrict,
  room_id      uuid references public.rooms (id) on delete set null,  -- optional preference
  full_name    text not null check (char_length(btrim(full_name)) between 2 and 100),
  email        text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  phone        text check (phone ~ '^(\+639|09)\d{9}$'),
  message      text not null check (char_length(btrim(message)) between 10 and 2000),
  status       text not null default 'new' check (status in ('new', 'responded', 'resolved', 'archived')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint inquiries_contact_required check (email is not null or phone is not null)
);

create index inquiries_property_id_idx on public.inquiries (property_id, status, created_at desc);
create index inquiries_room_id_idx on public.inquiries (room_id);

-- -----------------------------------------------------------------------------
-- 12. reports — visitor reports about listings
-- -----------------------------------------------------------------------------
create table public.reports (
  id               uuid primary key default gen_random_uuid(),
  property_id      uuid not null references public.properties (id) on delete restrict,
  reason           text not null check (reason in (
                     'misleading_info', 'fake_listing', 'inappropriate_content', 'scam_suspected', 'other')),
  description      text not null check (char_length(btrim(description)) between 10 and 2000),
  reporter_email   text check (reporter_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(reporter_email) <= 254),
  status           text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  resolution_note  text check (char_length(resolution_note) <= 1000),
  resolved_by      uuid references public.profiles (id) on delete set null,
  resolved_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index reports_property_id_idx on public.reports (property_id);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_resolved_by_idx on public.reports (resolved_by);

-- -----------------------------------------------------------------------------
-- 13. announcements — admin → landlord notices
-- -----------------------------------------------------------------------------
create table public.announcements (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(btrim(title)) between 3 and 150),
  body          text not null check (char_length(btrim(body)) between 1 and 5000),
  is_published  boolean not null default false,
  published_at  timestamptz,
  created_by    uuid not null references public.profiles (id) on delete restrict,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index announcements_published_idx on public.announcements (published_at desc) where is_published;
create index announcements_created_by_idx on public.announcements (created_by);

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
create trigger profiles_set_updated_at        before update on public.profiles        for each row execute function public.set_updated_at();
create trigger properties_set_updated_at      before update on public.properties      for each row execute function public.set_updated_at();
create trigger rooms_set_updated_at           before update on public.rooms           for each row execute function public.set_updated_at();
create trigger occupants_set_updated_at       before update on public.occupants       for each row execute function public.set_updated_at();
create trigger payment_records_set_updated_at before update on public.payment_records for each row execute function public.set_updated_at();
create trigger inquiries_set_updated_at       before update on public.inquiries       for each row execute function public.set_updated_at();
create trigger reports_set_updated_at         before update on public.reports         for each row execute function public.set_updated_at();
create trigger announcements_set_updated_at   before update on public.announcements   for each row execute function public.set_updated_at();
