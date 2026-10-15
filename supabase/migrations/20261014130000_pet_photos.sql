-- =====================================================================
-- Kho ảnh thú cưng (Supabase Storage). Chạy MỘT LẦN trên Lovable Cloud.
-- Ảnh xem công khai qua đường dẫn; mỗi tài khoản chỉ tải lên / thay / xoá
-- ảnh trong thư mục mang id của chính mình: pet-photos/<user id>/<tên file>.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pet-photos', 'pet-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Xem ảnh thú cưng" on storage.objects;
create policy "Xem ảnh thú cưng" on storage.objects
  for select using (bucket_id = 'pet-photos');

drop policy if exists "Tải ảnh thú cưng vào thư mục của mình" on storage.objects;
create policy "Tải ảnh thú cưng vào thư mục của mình" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Sửa ảnh thú cưng của mình" on storage.objects;
create policy "Sửa ảnh thú cưng của mình" on storage.objects
  for update to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Xoá ảnh thú cưng của mình" on storage.objects;
create policy "Xoá ảnh thú cưng của mình" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
