-- Private buckets. Objects live under "<user id>/..." and only that user can touch them.
-- Images are served to the app through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('wardrobe-images',  'wardrobe-images',  false, 5242880, array['image/jpeg','image/png','image/webp']),
  ('mannequin-assets', 'mannequin-assets', false, 3145728, array['image/png']),
  ('outfit-previews',  'outfit-previews',  false, 3145728, array['image/jpeg','image/png','image/webp']),
  ('profile-avatars',  'profile-avatars',  false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "shringaar owner read" on storage.objects for select to authenticated using (
  bucket_id in ('wardrobe-images','mannequin-assets','outfit-previews','profile-avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "shringaar owner upload" on storage.objects for insert to authenticated with check (
  bucket_id in ('wardrobe-images','mannequin-assets','outfit-previews','profile-avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "shringaar owner update" on storage.objects for update to authenticated using (
  bucket_id in ('wardrobe-images','mannequin-assets','outfit-previews','profile-avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (
  bucket_id in ('wardrobe-images','mannequin-assets','outfit-previews','profile-avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "shringaar owner delete" on storage.objects for delete to authenticated using (
  bucket_id in ('wardrobe-images','mannequin-assets','outfit-previews','profile-avatars')
  and (storage.foldername(name))[1] = (select auth.uid())::text);
