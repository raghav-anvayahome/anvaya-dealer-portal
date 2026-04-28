-- ============================================================
-- Anvaya Home — Custom Requests
-- Run in Supabase → SQL Editor → New query
-- ============================================================

create table if not exists public.custom_requests (
  id               uuid primary key default gen_random_uuid(),
  dealer_id        uuid not null references auth.users(id),
  product_category text not null,
  description      text not null,
  image_url        text,
  fabric_preference text,
  status           text not null default 'pending',
    -- pending → quoted → accepted → rejected
  quoted_price     integer,
  admin_notes      text,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

alter table public.custom_requests enable row level security;

create policy "Dealers view own custom requests"
  on public.custom_requests for select
  using (auth.uid() = dealer_id);

create policy "Dealers create custom requests"
  on public.custom_requests for insert
  with check (auth.uid() = dealer_id);

create policy "Admins view all custom requests"
  on public.custom_requests for select
  using (exists (select 1 from public.admins where user_id = auth.uid()));

create policy "Admins update custom requests"
  on public.custom_requests for update
  using (exists (select 1 from public.admins where user_id = auth.uid()));

-- REQUIRED: dealers must be able to update their own request (accept/decline a quote)
create policy "Dealers update own custom requests"
  on public.custom_requests for update
  using (auth.uid() = dealer_id);

-- REQUIRED: add order_id column if not already present
alter table public.custom_requests
  add column if not exists order_id uuid references public.orders(id);

-- Storage bucket for reference images
-- After running this SQL, also do the following manually in Supabase:
-- 1. Go to Storage → New bucket
-- 2. Name it: custom-request-images
-- 3. Toggle ON "Public bucket" (so images can be previewed by admin)
