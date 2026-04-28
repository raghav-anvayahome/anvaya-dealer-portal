-- ============================================================
-- Anvaya Home — Per-dealer, per-category discount model
-- Run in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Category defaults (global admin-set defaults + caps)
create table if not exists public.category_defaults (
  category         text primary key,
  default_discount numeric(4,3) not null default 0.25,
  discount_cap     numeric(4,3) not null default 0.40,
  constraint valid_discount check (default_discount >= 0 and default_discount <= 1),
  constraint valid_cap      check (discount_cap     >= 0 and discount_cap     <= 1)
);

alter table public.category_defaults enable row level security;

do $$ begin
  create policy "Authenticated users read category defaults"
    on public.category_defaults for select to authenticated using (true);
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "Admins manage category defaults"
    on public.category_defaults for all
    using (public.is_admin()) with check (public.is_admin());
exception when duplicate_object then null;
end $$;

-- Seed defaults for all product categories (25% off list, cap at 40%)
insert into public.category_defaults (category, default_discount, discount_cap) values
  ('sofas',      0.25, 0.40),
  ('chairs',     0.25, 0.40),
  ('dining',     0.25, 0.40),
  ('beds',       0.25, 0.40),
  ('mattresses', 0.25, 0.40),
  ('storage',    0.25, 0.40)
on conflict (category) do nothing;

-- 2. Per-dealer, per-category discount overrides
create table if not exists public.dealer_category_discounts (
  id           uuid primary key default gen_random_uuid(),
  dealer_id    uuid not null references public.dealers(id) on delete cascade,
  category     text not null references public.category_defaults(category),
  discount_pct numeric(4,3) not null,
  constraint valid_discount_pct check (discount_pct >= 0 and discount_pct <= 1),
  unique(dealer_id, category)
);

alter table public.dealer_category_discounts enable row level security;

do $$ begin
  create policy "Dealers read own discounts"
    on public.dealer_category_discounts for select to authenticated
    using (dealer_id = auth.uid());
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "Admins manage dealer discounts"
    on public.dealer_category_discounts for all
    using (public.is_admin()) with check (public.is_admin());
exception when duplicate_object then null;
end $$;
