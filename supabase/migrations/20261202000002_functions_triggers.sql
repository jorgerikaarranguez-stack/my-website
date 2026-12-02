-- =============================================================================
-- Abodee · Migration 2 · Functions and triggers
-- Business rules enforced inside the database, so they hold no matter which
-- client sends the request.
--
-- SECURITY DEFINER functions run with the owner's privileges (bypassing RLS).
-- Each one sets `search_path = ''` and uses fully-qualified names so it cannot
-- be hijacked, and exposes only a yes/no or a number — never private rows.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A. Authorization helpers (used by RLS policies in migration 4)
-- -----------------------------------------------------------------------------

-- True when the current user is an ACTIVE admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status = 'active'
  );
$$;

-- True when the current user is an ACTIVE landlord. Suspended landlords get false,
-- which switches off every landlord policy at once.
create or replace function public.is_active_landlord()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'landlord' and status = 'active'
  );
$$;

-- True when the current (active) landlord owns the property.
create or replace function public.owns_property(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_landlord() and exists (
    select 1 from public.properties
    where id = p_property_id and landlord_id = (select auth.uid())
  );
$$;

-- True when the current (active) landlord owns the room's property.
create or replace function public.owns_room(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_landlord() and exists (
    select 1
    from public.rooms r
    join public.properties p on p.id = r.property_id
    where r.id = p_room_id and p.landlord_id = (select auth.uid())
  );
$$;

-- True when the current (active) landlord owns the occupant's room.
create or replace function public.owns_occupant(p_occupant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_landlord() and exists (
    select 1
    from public.occupants o
    join public.rooms r on r.id = o.room_id
    join public.properties p on p.id = r.property_id
    where o.id = p_occupant_id and p.landlord_id = (select auth.uid())
  );
$$;

-- True when a property is visible to the public: published, not archived, and
-- owned by a landlord who is not suspended.
create or replace function public.is_public_property(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.properties p
    join public.profiles pr on pr.id = p.landlord_id
    where p.id = p_property_id
      and p.status = 'published'
      and p.archived_at is null
      and pr.status = 'active'
  );
$$;

-- Number of people currently living in a room. Returns only a count, so the
-- public view can show "X slots left" without exposing who the occupants are.
create or replace function public.room_active_occupant_count(p_room_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.occupants
  where room_id = p_room_id and move_out_date is null;
$$;

-- -----------------------------------------------------------------------------
-- B. Profiles: creation on signup, email sync, protected fields
-- -----------------------------------------------------------------------------

-- Creates the profile when someone signs up. The role is ALWAYS 'landlord':
-- whatever the browser sends is ignored. Admins are promoted manually via SQL.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name  text := btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  v_phone text := btrim(coalesce(new.raw_user_meta_data ->> 'phone', ''));
begin
  if char_length(v_name) < 2 then
    v_name := left(split_part(new.email, '@', 1), 100);
  end if;
  if v_phone !~ '^(\+639|09)\d{9}$' then
    v_phone := null;
  end if;

  insert into public.profiles (id, email, full_name, phone, role, status)
  values (new.id, new.email, left(v_name, 100), v_phone, 'landlord', 'active');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keeps profiles.email in sync when a user changes their email.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Guards role, status, and email against unauthorized changes.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- No logged-in user means a trusted system context (SQL Editor, auth triggers).
  if (select auth.uid()) is null then
    return new;
  end if;

  if new.id <> old.id then
    raise exception 'Profile id cannot be changed.';
  end if;

  if new.role <> old.role then
    raise exception 'Roles can only be changed by the platform owner through SQL.';
  end if;

  if new.email <> old.email then
    raise exception 'Email is managed by authentication and cannot be edited here.';
  end if;

  if new.status <> old.status then
    if not public.is_admin() then
      raise exception 'Only administrators can change account status.';
    end if;
    if new.id = (select auth.uid()) then
      raise exception 'Administrators cannot change their own account status.';
    end if;
    if old.role = 'admin' then
      raise exception 'Administrator accounts cannot be suspended from the app.';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- -----------------------------------------------------------------------------
-- C. Properties: slugs, moderation workflow, featuring
-- -----------------------------------------------------------------------------

-- "Casa Mia — Dahican!" → "casa-mia-dahican"
create or replace function public.slugify(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(btrim(regexp_replace(lower(p_text), '[^a-z0-9]+', '-', 'g'), '-'), ''),
    'property'
  );
$$;

-- Returns a slug for the name that no OTHER property uses (adds -2, -3, … if needed).
create or replace function public.unique_property_slug(p_name text, p_property_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base      text := left(public.slugify(p_name), 80);
  v_candidate text := v_base;
  v_suffix    integer := 1;
begin
  -- Trim a trailing dash left by the length cut.
  v_base := btrim(v_base, '-');
  v_candidate := v_base;
  while exists (
    select 1 from public.properties
    where slug = v_candidate and id is distinct from p_property_id
  ) loop
    v_suffix := v_suffix + 1;
    v_candidate := v_base || '-' || v_suffix;
  end loop;
  return v_candidate;
end;
$$;

-- New properties: landlords always start with a clean draft they own.
create or replace function public.prepare_new_property()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_admin() then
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

create trigger properties_prepare_insert
  before insert on public.properties
  for each row execute function public.prepare_new_property();

-- The listing workflow (decisions #3, #5, #6):
--  * Landlords may only make these status moves:
--      draft → pending (submit)        rejected → pending (resubmit)
--      pending → draft (withdraw)      published → draft (hide temporarily)
--  * Editing name, description, address, barangay or house rules of a
--    PUBLISHED listing sends it back to 'pending' automatically.
--  * Only admins publish, reject, suspend, or feature listings.
--  * Leaving 'published' (or being archived) removes the featured flag.
--  * The slug follows the name until the listing is first published.
create or replace function public.enforce_property_workflow()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_is_admin boolean := public.is_admin();
  v_content_changed boolean :=
       new.name           is distinct from old.name
    or new.description    is distinct from old.description
    or new.street_address is distinct from old.street_address
    or new.barangay_id    is distinct from old.barangay_id
    or new.house_rules    is distinct from old.house_rules;
begin
  -- System context (SQL Editor) is trusted.
  if (select auth.uid()) is null then
    v_is_admin := true;
  end if;

  if new.id <> old.id or new.landlord_id <> old.landlord_id or new.created_at <> old.created_at then
    raise exception 'Property ownership and identity cannot be changed.';
  end if;

  if not v_is_admin then
    -- Fields only the system/admin may set.
    if new.is_featured     is distinct from old.is_featured
    or new.moderation_note is distinct from old.moderation_note
    or new.published_at    is distinct from old.published_at
    or new.submitted_at    is distinct from old.submitted_at
    or new.slug            is distinct from old.slug then
      raise exception 'You cannot change moderation fields of a listing.';
    end if;

    if old.status = 'suspended' and new.status <> old.status then
      raise exception 'This listing is suspended. Contact the administrator.';
    end if;

    if new.status <> old.status and not (
         (old.status = 'draft'     and new.status = 'pending')
      or (old.status = 'rejected'  and new.status = 'pending')
      or (old.status = 'pending'   and new.status = 'draft')
      or (old.status = 'published' and new.status = 'draft')
      or (old.status = 'published' and new.status = 'pending')
    ) then
      raise exception 'Listing status cannot change from % to %.', old.status, new.status;
    end if;

    -- Content edit on a live listing → back to review.
    if old.status = 'published' and new.status = 'published' and v_content_changed then
      new.status := 'pending';
    end if;

    -- Restoring an archived listing brings it back as a draft (unless suspended).
    if old.archived_at is not null and new.archived_at is null and new.status <> 'suspended' then
      new.status := 'draft';
    end if;

    -- Archiving takes the listing off the site (suspension is kept as-is).
    if old.archived_at is null and new.archived_at is not null and new.status in ('pending', 'published') then
      new.status := 'draft';
    end if;
  end if;

  -- Bookkeeping that applies to everyone.
  if new.status = 'pending' and old.status <> 'pending' then
    new.submitted_at := now();
  end if;

  if new.status = 'published' then
    new.published_at := coalesce(old.published_at, now());
    new.moderation_note := null;
  end if;

  if new.status <> 'published' or new.archived_at is not null then
    new.is_featured := false;
  end if;

  -- A resubmitted listing starts its review with a clean slate.
  if new.status = 'pending' then
    new.moderation_note := null;
  end if;

  -- Slug follows the name only while the listing has never been public.
  if new.name is distinct from old.name and old.published_at is null then
    new.slug := public.unique_property_slug(new.name, new.id);
  end if;

  return new;
end;
$$;

create trigger properties_enforce_workflow
  before update on public.properties
  for each row execute function public.enforce_property_workflow();

-- -----------------------------------------------------------------------------
-- D. Photos: limit of 10, and photo changes on a live listing trigger review
-- -----------------------------------------------------------------------------
create or replace function public.enforce_photo_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Lock the property row so two simultaneous uploads can't both pass the check.
  perform 1 from public.properties where id = new.property_id for update;

  if (select count(*) from public.property_photos where property_id = new.property_id) >= 10 then
    raise exception 'A property can have at most 10 photos.';
  end if;
  return new;
end;
$$;

create trigger property_photos_limit
  before insert on public.property_photos
  for each row execute function public.enforce_photo_limit();

create or replace function public.photos_changed_send_to_review()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_property_id uuid := coalesce(new.property_id, old.property_id);
begin
  -- Admin removals (moderation) do not send the listing back to review.
  if not public.is_admin() then
    update public.properties
    set status = 'pending'
    where id = v_property_id and status = 'published';
  end if;
  return null;
end;
$$;

create trigger property_photos_review
  after insert or delete on public.property_photos
  for each row execute function public.photos_changed_send_to_review();

-- -----------------------------------------------------------------------------
-- E. Rooms and occupants: capacity and automatic room status (decision #8)
-- -----------------------------------------------------------------------------

-- Recalculates a room's status from its occupants. A manual 'unavailable'
-- (e.g. under repair) is never overwritten.
create or replace function public.recalculate_room_status(p_room_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_room   public.rooms;
  v_active integer;
begin
  select * into v_room from public.rooms where id = p_room_id;
  if not found or v_room.status = 'unavailable' then
    return;
  end if;

  v_active := public.room_active_occupant_count(p_room_id);

  update public.rooms
  set status = case
    when v_room.pricing_type = 'per_room' and v_active >= 1 then 'occupied'
    when v_room.pricing_type = 'per_bed'  and v_active >= v_room.capacity then 'occupied'
    else 'available'
  end
  where id = p_room_id;
end;
$$;

-- Before an occupant moves in (or is moved): room must exist, be active,
-- not 'unavailable', and have space.
create or replace function public.enforce_room_capacity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_room   public.rooms;
  v_active integer;
begin
  -- Only check when someone becomes an active occupant of a room.
  if new.move_out_date is not null then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.room_id = new.room_id and old.move_out_date is null then
    return new;
  end if;

  -- Lock the room so two simultaneous move-ins can't both take the last slot.
  select * into v_room from public.rooms where id = new.room_id for update;

  if v_room.archived_at is not null then
    raise exception 'This room is archived.';
  end if;
  if v_room.status = 'unavailable' then
    raise exception 'This room is marked unavailable.';
  end if;

  v_active := public.room_active_occupant_count(new.room_id);
  if v_active >= v_room.capacity then
    raise exception 'Room "%" is full (capacity %).', v_room.name, v_room.capacity;
  end if;

  return new;
end;
$$;

create trigger occupants_enforce_capacity
  before insert or update on public.occupants
  for each row execute function public.enforce_room_capacity();

create or replace function public.occupants_sync_room_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    perform public.recalculate_room_status(new.room_id);
  end if;
  if tg_op in ('UPDATE', 'DELETE') and (tg_op = 'DELETE' or old.room_id <> new.room_id) then
    perform public.recalculate_room_status(old.room_id);
  end if;
  return null;
end;
$$;

create trigger occupants_sync_room_status
  after insert or update or delete on public.occupants
  for each row execute function public.occupants_sync_room_status();

-- Room edits: protect consistency with current occupants.
create or replace function public.enforce_room_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_active integer := public.room_active_occupant_count(new.id);
begin
  if new.property_id <> old.property_id then
    raise exception 'A room cannot be moved to another property.';
  end if;
  if new.capacity < v_active then
    raise exception 'Capacity cannot be lower than the % current occupant(s).', v_active;
  end if;
  if new.archived_at is not null and old.archived_at is null and v_active > 0 then
    raise exception 'Move out all occupants before archiving this room.';
  end if;
  return new;
end;
$$;

create trigger rooms_enforce_rules
  before update on public.rooms
  for each row execute function public.enforce_room_rules();

-- When pricing type or capacity changes, or the room leaves 'unavailable',
-- recompute its status from occupants.
create or replace function public.rooms_resync_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    return null; -- avoid re-entering from recalculate_room_status's own update
  end if;
  if new.pricing_type is distinct from old.pricing_type
  or new.capacity     is distinct from old.capacity
  or (old.status = 'unavailable' and new.status <> 'unavailable') then
    perform public.recalculate_room_status(new.id);
  end if;
  return null;
end;
$$;

create trigger rooms_resync_status
  after update on public.rooms
  for each row execute function public.rooms_resync_status();

-- -----------------------------------------------------------------------------
-- F. Inquiries and reports: integrity and spam protection (decision #11)
-- -----------------------------------------------------------------------------

-- Runs as definer because anonymous visitors cannot read other inquiries,
-- and the rate limit needs to count them.
create or replace function public.prepare_inquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.email := nullif(lower(btrim(new.email)), '');
  new.phone := nullif(btrim(new.phone), '');
  new.status := 'new';

  if new.room_id is not null and not exists (
    select 1 from public.rooms
    where id = new.room_id and property_id = new.property_id and archived_at is null
  ) then
    raise exception 'The selected room does not belong to this property.';
  end if;

  if (
    select count(*) from public.inquiries
    where property_id = new.property_id
      and created_at > now() - interval '1 hour'
      and ((new.email is not null and email = new.email)
        or (new.phone is not null and phone = new.phone))
  ) >= 3 then
    raise exception 'Too many inquiries. Please wait an hour before sending another.'
      using errcode = 'P0429';
  end if;

  if (
    select count(*) from public.inquiries
    where property_id = new.property_id and created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'This listing is receiving too many inquiries. Please try again later.'
      using errcode = 'P0429';
  end if;

  return new;
end;
$$;

create trigger inquiries_prepare
  before insert on public.inquiries
  for each row execute function public.prepare_inquiry();

create or replace function public.prepare_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.reporter_email  := nullif(lower(btrim(new.reporter_email)), '');
  new.status          := 'open';
  new.resolution_note := null;
  new.resolved_by     := null;
  new.resolved_at     := null;

  if new.reporter_email is not null and (
    select count(*) from public.reports
    where property_id = new.property_id
      and reporter_email = new.reporter_email
      and created_at > now() - interval '1 hour'
  ) >= 3 then
    raise exception 'You have already reported this listing. Please wait before reporting again.'
      using errcode = 'P0429';
  end if;

  if (
    select count(*) from public.reports
    where property_id = new.property_id and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many reports for this listing right now. Please try again later.'
      using errcode = 'P0429';
  end if;

  return new;
end;
$$;

create trigger reports_prepare
  before insert on public.reports
  for each row execute function public.prepare_report();

-- Records who resolved a report and when.
create or replace function public.track_report_resolution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status in ('resolved', 'dismissed') and old.status not in ('resolved', 'dismissed') then
    new.resolved_by := (select auth.uid());
    new.resolved_at := now();
  elsif new.status in ('open', 'reviewed') then
    new.resolved_by := null;
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

create trigger reports_track_resolution
  before update on public.reports
  for each row execute function public.track_report_resolution();

-- -----------------------------------------------------------------------------
-- G. Announcements: author and publish date
-- -----------------------------------------------------------------------------
create or replace function public.prepare_announcement()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce((select auth.uid()), new.created_by);
  else
    new.created_by := old.created_by;
  end if;

  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    new.published_at := now();
  elsif not new.is_published then
    new.published_at := null;
  end if;
  return new;
end;
$$;

create trigger announcements_prepare
  before insert or update on public.announcements
  for each row execute function public.prepare_announcement();
