-- =============================================================================
-- Abodee · Migration 4 · Privileges and Row Level Security
--
-- Two layers:
--   1. GRANTs   — which operations (and columns) each database role may use.
--   2. POLICIES — which ROWS those operations may touch.
--
-- Roles: `anon` = public visitor (no login), `authenticated` = logged-in user.
-- Whether an authenticated user is a landlord or an admin is decided by the
-- helper functions from migration 2, which read the role from `profiles`
-- (never from anything the browser sends).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Start from zero: remove Supabase's default broad privileges
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

-- Note: helper functions keep their default EXECUTE privilege because triggers
-- call them as the logged-in user. They are safe to expose: recalculate_room_status
-- runs under the caller's RLS, and the definer helpers return only true/false,
-- a count, or a free slug — never private rows.

-- -----------------------------------------------------------------------------
-- 2. Grants
-- -----------------------------------------------------------------------------

-- Lookup tables: everyone reads; admins write (restricted by policies below).
grant select on public.barangays, public.room_types, public.amenities to anon, authenticated;
grant insert, update, delete on public.barangays, public.room_types, public.amenities to authenticated;

-- Profiles: no public access at all (decision #9).
grant select on public.profiles to authenticated;
grant update (full_name, phone, status) on public.profiles to authenticated;

-- Properties and their public parts.
grant select on public.properties, public.property_photos, public.property_amenities, public.rooms to anon;
grant select, insert, update, delete on public.properties, public.rooms to authenticated;
grant select, insert, delete on public.property_photos, public.property_amenities to authenticated;
grant update (is_cover, sort_order) on public.property_photos to authenticated;

-- Private landlord records.
grant select, insert, update, delete on public.occupants, public.payment_records to authenticated;

-- Inquiries: visitors may only INSERT, and only the form fields.
grant insert (property_id, room_id, full_name, email, phone, message) on public.inquiries to anon, authenticated;
grant select on public.inquiries to authenticated;
grant update (status) on public.inquiries to authenticated;

-- Reports: visitors may only INSERT, and only the form fields.
grant insert (property_id, reason, description, reporter_email) on public.reports to anon, authenticated;
grant select on public.reports to authenticated;
grant update (status, resolution_note) on public.reports to authenticated;

-- Announcements: logged-in users only.
grant select, insert, update, delete on public.announcements to authenticated;

-- Public view.
grant select on public.public_property_listings to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Enable RLS on EVERY table (no policy = no access)
-- -----------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.barangays          enable row level security;
alter table public.room_types         enable row level security;
alter table public.amenities          enable row level security;
alter table public.properties         enable row level security;
alter table public.property_photos    enable row level security;
alter table public.property_amenities enable row level security;
alter table public.rooms              enable row level security;
alter table public.occupants          enable row level security;
alter table public.payment_records    enable row level security;
alter table public.inquiries          enable row level security;
alter table public.reports            enable row level security;
alter table public.announcements      enable row level security;

-- -----------------------------------------------------------------------------
-- 4. Policies
-- -----------------------------------------------------------------------------

-- profiles ---------------------------------------------------------------------
create policy "Users read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "Admins read all profiles"
  on public.profiles for select to authenticated
  using (public.is_admin());

create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Admins update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
-- No INSERT policy: profiles are created only by the signup trigger.
-- No DELETE policy: profiles are removed only when the auth user is deleted.

-- lookup tables ---------------------------------------------------------------
create policy "Anyone reads barangays"   on public.barangays  for select to anon, authenticated using (true);
create policy "Anyone reads room types"  on public.room_types for select to anon, authenticated using (true);
create policy "Anyone reads amenities"   on public.amenities  for select to anon, authenticated using (true);

create policy "Admins insert barangays"  on public.barangays  for insert to authenticated with check (public.is_admin());
create policy "Admins update barangays"  on public.barangays  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete barangays"  on public.barangays  for delete to authenticated using (public.is_admin());
create policy "Admins insert room types" on public.room_types for insert to authenticated with check (public.is_admin());
create policy "Admins update room types" on public.room_types for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete room types" on public.room_types for delete to authenticated using (public.is_admin());
create policy "Admins insert amenities"  on public.amenities  for insert to authenticated with check (public.is_admin());
create policy "Admins update amenities"  on public.amenities  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete amenities"  on public.amenities  for delete to authenticated using (public.is_admin());

-- properties ------------------------------------------------------------------
create policy "Public reads published properties"
  on public.properties for select to anon, authenticated
  using (status = 'published' and archived_at is null and public.is_public_property(id));

create policy "Landlords read their own properties"
  on public.properties for select to authenticated
  using (landlord_id = (select auth.uid()) and public.is_active_landlord());

create policy "Admins read all properties"
  on public.properties for select to authenticated
  using (public.is_admin());

create policy "Landlords create their own properties"
  on public.properties for insert to authenticated
  with check (landlord_id = (select auth.uid()) and public.is_active_landlord());

create policy "Landlords update their own properties"
  on public.properties for update to authenticated
  using (landlord_id = (select auth.uid()) and public.is_active_landlord())
  with check (landlord_id = (select auth.uid()) and public.is_active_landlord());

create policy "Admins update properties"
  on public.properties for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Hard delete only for never-published drafts/rejections. Anything with
-- history is protected by ON DELETE RESTRICT and must be archived instead.
create policy "Landlords delete unpublished properties"
  on public.properties for delete to authenticated
  using (
    landlord_id = (select auth.uid())
    and public.is_active_landlord()
    and status in ('draft', 'rejected')
    and published_at is null
  );

-- property_photos -------------------------------------------------------------
create policy "Public reads photos of published properties"
  on public.property_photos for select to anon, authenticated
  using (public.is_public_property(property_id));

create policy "Landlords read their property photos"
  on public.property_photos for select to authenticated
  using (public.owns_property(property_id));

create policy "Admins read all photos"
  on public.property_photos for select to authenticated
  using (public.is_admin());

create policy "Landlords add photos to their properties"
  on public.property_photos for insert to authenticated
  with check (
    public.owns_property(property_id)
    -- File must live in the landlord's own folder for this property.
    and storage_path like (select auth.uid())::text || '/' || property_id::text || '/%'
  );

create policy "Landlords update their property photos"
  on public.property_photos for update to authenticated
  using (public.owns_property(property_id))
  with check (public.owns_property(property_id));

create policy "Landlords delete their property photos"
  on public.property_photos for delete to authenticated
  using (public.owns_property(property_id));

create policy "Admins delete photos"
  on public.property_photos for delete to authenticated
  using (public.is_admin());

-- property_amenities ----------------------------------------------------------
create policy "Public reads amenities of published properties"
  on public.property_amenities for select to anon, authenticated
  using (public.is_public_property(property_id));

create policy "Landlords read their property amenities"
  on public.property_amenities for select to authenticated
  using (public.owns_property(property_id));

create policy "Admins read all property amenities"
  on public.property_amenities for select to authenticated
  using (public.is_admin());

create policy "Landlords add amenities to their properties"
  on public.property_amenities for insert to authenticated
  with check (public.owns_property(property_id));

create policy "Landlords remove amenities from their properties"
  on public.property_amenities for delete to authenticated
  using (public.owns_property(property_id));

-- rooms -----------------------------------------------------------------------
create policy "Public reads rooms of published properties"
  on public.rooms for select to anon, authenticated
  using (archived_at is null and public.is_public_property(property_id));

create policy "Landlords read their rooms"
  on public.rooms for select to authenticated
  using (public.owns_property(property_id));

create policy "Admins read all rooms"
  on public.rooms for select to authenticated
  using (public.is_admin());

create policy "Landlords create rooms in their properties"
  on public.rooms for insert to authenticated
  with check (public.owns_property(property_id));

create policy "Landlords update their rooms"
  on public.rooms for update to authenticated
  using (public.owns_property(property_id))
  with check (public.owns_property(property_id));

create policy "Landlords delete their rooms"
  on public.rooms for delete to authenticated
  using (public.owns_property(property_id));

-- occupants (private) ---------------------------------------------------------
create policy "Landlords read their occupants"
  on public.occupants for select to authenticated
  using (public.owns_room(room_id));

create policy "Admins read all occupants"
  on public.occupants for select to authenticated
  using (public.is_admin());

create policy "Landlords add occupants to their rooms"
  on public.occupants for insert to authenticated
  with check (public.owns_room(room_id));

create policy "Landlords update their occupants"
  on public.occupants for update to authenticated
  using (public.owns_room(room_id))
  with check (public.owns_room(room_id));

create policy "Landlords delete their occupants"
  on public.occupants for delete to authenticated
  using (public.owns_room(room_id));

-- payment_records (private) ---------------------------------------------------
create policy "Landlords read their payment records"
  on public.payment_records for select to authenticated
  using (public.owns_occupant(occupant_id));

create policy "Admins read all payment records"
  on public.payment_records for select to authenticated
  using (public.is_admin());

create policy "Landlords add payment records"
  on public.payment_records for insert to authenticated
  with check (public.owns_occupant(occupant_id));

create policy "Landlords update their payment records"
  on public.payment_records for update to authenticated
  using (public.owns_occupant(occupant_id))
  with check (public.owns_occupant(occupant_id));

create policy "Landlords delete their payment records"
  on public.payment_records for delete to authenticated
  using (public.owns_occupant(occupant_id));

-- inquiries -------------------------------------------------------------------
create policy "Anyone sends inquiries about published properties"
  on public.inquiries for insert to anon, authenticated
  with check (status = 'new' and public.is_public_property(property_id));

create policy "Landlords read inquiries for their properties"
  on public.inquiries for select to authenticated
  using (public.owns_property(property_id));

create policy "Admins read all inquiries"
  on public.inquiries for select to authenticated
  using (public.is_admin());

create policy "Landlords update inquiry status"
  on public.inquiries for update to authenticated
  using (public.owns_property(property_id))
  with check (public.owns_property(property_id));

-- reports ---------------------------------------------------------------------
create policy "Anyone reports published properties"
  on public.reports for insert to anon, authenticated
  with check (status = 'open' and public.is_public_property(property_id));

create policy "Admins read reports"
  on public.reports for select to authenticated
  using (public.is_admin());

create policy "Admins update reports"
  on public.reports for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- announcements ---------------------------------------------------------------
create policy "Landlords read published announcements"
  on public.announcements for select to authenticated
  using (is_published and public.is_active_landlord());

create policy "Admins read all announcements"
  on public.announcements for select to authenticated
  using (public.is_admin());

create policy "Admins create announcements"
  on public.announcements for insert to authenticated
  with check (public.is_admin());

create policy "Admins update announcements"
  on public.announcements for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete announcements"
  on public.announcements for delete to authenticated
  using (public.is_admin());
