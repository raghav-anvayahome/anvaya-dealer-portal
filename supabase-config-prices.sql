-- ============================================================
-- Anvaya Home — Per-Configuration Pricing
-- Run once in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Create config_prices table
create table if not exists public.config_prices (
  id        uuid primary key default gen_random_uuid(),
  config_id uuid not null references public.product_configs(id) on delete cascade,
  tier      text not null check (tier in ('standard', 'standard_transport', 'new_dealer')),
  price     integer not null check (price > 0),
  unique (config_id, tier)
);

alter table public.config_prices enable row level security;

-- Dealers read only their own tier; admins read all
do $$ begin
  create policy "Dealers read own tier config prices"
    on public.config_prices for select
    to authenticated
    using (
      tier = (select price_tier from public.dealers where id = auth.uid())
      or public.is_admin()
    );
exception when duplicate_object then null;
end $$;

-- Admins full CRUD
do $$ begin
  create policy "Admins manage config prices"
    on public.config_prices for all
    using (public.is_admin())
    with check (public.is_admin());
exception when duplicate_object then null;
end $$;


-- 2. Migrate existing prices from product_prices → config_prices
-- Every config of a product inherits the product's flat price as a starting point.
insert into public.config_prices (config_id, tier, price)
select pc.id, pp.tier, pp.price
from public.product_prices pp
join public.product_configs pc on pc.product_id = pp.product_id
on conflict (config_id, tier) do nothing;


-- 3. product_prices is now redundant.
--    Verify config_prices looks correct in the Supabase UI, then drop it:
--    drop table if exists public.product_prices;
--    (Leaving it in place for now so you can verify before removing.)
