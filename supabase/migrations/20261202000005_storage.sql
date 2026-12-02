-- =============================================================================
-- Abodee · Migration 5 · Storage for property photos (decision #12)
--
-- Bucket: property-photos (public read, so listing images load fast via URL).
-- File layout: {landlord_id}/{property_id}/{random-file-name}
-- Landlords may only upload into / delete from their OWN folder, and only for a
-- property they own. Files are named with random UUIDs, so unpublished photos
-- cannot be guessed.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-photos',
  'property-photos',
  true,
  5242880,  -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Folder helper: storage.foldername('a/b/c.jpg') → {a,b}
create policy "Landlords upload photos to their own property folders"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'property-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.owns_property(((storage.foldername(name))[2])::uuid)
  );

create policy "Landlords delete photos from their own folders"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'property-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Admins delete any property photo"
  on storage.objects for delete to authenticated
  using (bucket_id = 'property-photos' and public.is_admin());

-- Note: no SELECT policy is needed for viewing — public buckets serve files by
-- URL. Omitting it also prevents anyone from LISTING other landlords' files.
-- No UPDATE policy: replacing a photo = upload a new file + delete the old one.
