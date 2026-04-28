-- ============================================================
-- Anvaya Home — Admin setup
-- Run this in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Table that lists which users are admins
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.admins enable row level security;

-- 2. Helper function: returns true if the logged-in user is an admin
create or replace function public.is_admin()
returns boolean as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$ language sql security definer stable;

-- 3. Admins can view ALL orders (dealers already have their own policy)
create policy "Admins view all orders"
  on public.orders for select
  using (public.is_admin());

-- 4. Admins can update order status
create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin());

-- 4b. Admins can create orders on behalf of any dealer
create policy "Admins create orders"
  on public.orders for insert
  with check (exists (select 1 from public.admins where user_id = auth.uid()));

-- 5. Admins can view ALL order items
create policy "Admins view all order items"
  on public.order_items for select
  using (public.is_admin());

-- 5b. Admins can create order items
create policy "Admins create order items"
  on public.order_items for insert
  with check (exists (select 1 from public.admins where user_id = auth.uid()));

-- 6. Admins can view all dealer profiles
create policy "Admins view all dealers"
  on public.dealers for select
  using (public.is_admin());
