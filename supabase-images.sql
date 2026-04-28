-- ============================================================
-- Anvaya Home — Product Images
-- Run once in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Add image_url column to products
alter table public.products
  add column if not exists image_url text;

-- 2. Create storage bucket (public = anyone can read URLs)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- 3. Storage policies
-- Public read (anyone with the URL can view images)
do $$ begin
  create policy "Public read product images"
    on storage.objects for select
    to public
    using (bucket_id = 'product-images');
exception when duplicate_object then null;
end $$;

-- Admins can upload
do $$ begin
  create policy "Admins upload product images"
    on storage.objects for insert
    to authenticated
    with check (
      bucket_id = 'product-images'
      and exists (select 1 from public.admins where user_id = auth.uid())
    );
exception when duplicate_object then null;
end $$;

-- Admins can replace (update)
do $$ begin
  create policy "Admins update product images"
    on storage.objects for update
    to authenticated
    using (
      bucket_id = 'product-images'
      and exists (select 1 from public.admins where user_id = auth.uid())
    );
exception when duplicate_object then null;
end $$;

-- Admins can delete
do $$ begin
  create policy "Admins delete product images"
    on storage.objects for delete
    to authenticated
    using (
      bucket_id = 'product-images'
      and exists (select 1 from public.admins where user_id = auth.uid())
    );
exception when duplicate_object then null;
end $$;
