-- Run this in Supabase Dashboard → SQL Editor.
-- Creates a private bucket. Users can only upload/read/delete objects
-- inside the folder named with their own authenticated user ID.

insert into storage.buckets (id, name, public)
values ('snapbooth-photos', 'snapbooth-photos', false)
on conflict (id) do nothing;

create policy "Users can upload their own SnapBooth photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'snapbooth-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Users can view their own SnapBooth photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'snapbooth-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Users can delete their own SnapBooth photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'snapbooth-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
