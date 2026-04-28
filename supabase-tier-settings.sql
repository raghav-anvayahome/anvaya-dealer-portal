-- ============================================================
-- Anvaya Home — Tier Settings & Pricing Simplification
-- Run once in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Promote transport-inclusive prices to be the new standard base price.
--    Old model: standard = ex-transport, standard_transport = incl. transport
--    New model: standard = list price (incl. transport), others calculated
update public.config_prices cp
set price = (
  select cp2.price from public.config_prices cp2
  where cp2.config_id = cp.config_id and cp2.tier = 'standard_transport'
)
where cp.tier = 'standard'
and exists (
  select 1 from public.config_prices cp2
  where cp2.config_id = cp.config_id and cp2.tier = 'standard_transport'
);

-- 2. Delete the now-redundant non-standard rows
delete from public.config_prices where tier != 'standard';

-- 3. Update config_prices check constraint to only allow 'standard'
alter table public.config_prices drop constraint if exists config_prices_tier_check;
alter table public.config_prices add constraint config_prices_tier_check
  check (tier = 'standard');

-- 4. Fix config_prices RLS — all authenticated users can read
--    (prices are now calculated in the app, not filtered per-tier in DB)
drop policy if exists "Dealers read own tier config prices" on public.config_prices;

do $$ begin
  create policy "Authenticated users read config prices"
    on public.config_prices for select
    to authenticated
    using (true);
exception when duplicate_object then null;
end $$;

-- 5. Rename dealer price_tier 'standard_transport' → 'premium'
alter table public.dealers drop constraint if exists dealers_price_tier_check;

update public.dealers set price_tier = 'premium' where price_tier = 'standard_transport';

alter table public.dealers add constraint dealers_price_tier_check
  check (price_tier in ('standard', 'premium', 'new_dealer'));

-- 6. Create tier_settings table (single-row config)
create table if not exists public.tier_settings (
  id                  integer primary key default 1,
  premium_discount    numeric(4,3) not null default 0.05,  -- 5% off for premium dealers
  new_dealer_premium  numeric(4,3) not null default 0.10,  -- 10% above list for new dealers
  constraint single_row check (id = 1)
);

alter table public.tier_settings enable row level security;

do $$ begin
  create policy "Authenticated users read tier settings"
    on public.tier_settings for select
    to authenticated
    using (true);
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "Admins update tier settings"
    on public.tier_settings for all
    using (public.is_admin())
    with check (public.is_admin());
exception when duplicate_object then null;
end $$;

-- Seed the single settings row
insert into public.tier_settings (id, premium_discount, new_dealer_premium)
values (1, 0.05, 0.10)
on conflict (id) do nothing;
