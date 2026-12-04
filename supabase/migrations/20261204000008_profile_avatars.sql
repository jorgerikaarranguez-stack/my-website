-- =============================================================================
-- Abodee · Migration 8 · Profile pictures (owner request)
-- STATUS: approved and run by the owner in the Supabase SQL Editor (2026-12-04).
--
-- Lets every logged-in user (admin or landlord) upload, change and remove
-- their OWN profile picture. Nothing else about profiles, roles or listings
-- changes, and no existing data is touched.
--
-- Bucket: avatars (public read, so the picture loads fast by URL).
-- File layout: {user_id}/{random-file-name}.{jpg|png|webp}, max 2 MB.
-- A user can only write, replace or delete files inside their own folder,
-- and their profile can only point to a file in their own folder.
-- =============================================================================

-- 1. Where the picture's file path is stored on the profile (empty = initials).
alter table public.profiles
  add column avatar_path text
  check (
    avatar_path is null
    or (
      avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
      and split_part(avatar_path, '/', 1) = id::text
    )
  );

comment on column public.profiles.avatar_path is 'Profile picture in the avatars bucket ({user_id}/{uuid}.ext), or null to show initials.';

-- Users may already update their own name and phone; allow the picture too.
grant update (avatar_path) on public.profiles to authenticated;

-- 2. The storage bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 3. Each user manages only the files in their own folder.
create policy "Users upload their own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users read their own avatar objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users delete their own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
