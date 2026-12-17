-- ============================================================================
-- Migration 0005: Supabase Storage Buckets & Per-User Folder Security Policies
-- ============================================================================
-- Creates public-read buckets for media assets:
--   avatars, banners, thumbnails, videos, post-images
-- Users can ONLY upload, overwrite, or delete files inside their own
-- top-level user ID folder: <bucket>/<auth.uid()>/<filename>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'banners',
    'banners',
    true,
    10485760, -- 10 MB
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'thumbnails',
    'thumbnails',
    true,
    10485760, -- 10 MB
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'videos',
    'videos',
    true,
    524288000, -- 500 MB
    array['video/mp4', 'video/webm', 'video/quicktime']
  ),
  (
    'post-images',
    'post-images',
    true,
    15728640, -- 15 MB
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- Storage Object Policies
-- ----------------------------------------------------------------------------

-- 1. Public read access for all 5 media buckets
drop policy if exists "Public read Rauth media buckets" on storage.objects;
create policy "Public read Rauth media buckets"
  on storage.objects for select
  using (
    bucket_id in ('avatars', 'banners', 'thumbnails', 'videos', 'post-images')
  );

-- 2. Authenticated upload ONLY to <bucket>/<auth.uid()>/...
drop policy if exists "Users upload to own user folder" on storage.objects;
create policy "Users upload to own user folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('avatars', 'banners', 'thumbnails', 'videos', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Authenticated update ONLY inside <bucket>/<auth.uid()>/...
drop policy if exists "Users update own user folder files" on storage.objects;
create policy "Users update own user folder files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('avatars', 'banners', 'thumbnails', 'videos', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars', 'banners', 'thumbnails', 'videos', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4. Authenticated delete ONLY inside <bucket>/<auth.uid()>/...
drop policy if exists "Users delete own user folder files" on storage.objects;
create policy "Users delete own user folder files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('avatars', 'banners', 'thumbnails', 'videos', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
