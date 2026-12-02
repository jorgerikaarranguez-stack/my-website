-- =============================================================================
-- Abodee · Migration 6 · Storage read policies (fix found by live testing)
--
-- The Supabase Storage API looks a file up (SELECT) before deleting it, so
-- delete requests silently removed nothing without a SELECT policy.
-- Landlords may read object records only inside their own folder; admins may
-- read all (needed to remove photos during moderation). Listing another
-- landlord's folder remains impossible. Public image URLs are unaffected.
-- =============================================================================

create policy "Landlords read objects in their own folders"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'property-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Admins read all property photo objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'property-photos' and public.is_admin());
