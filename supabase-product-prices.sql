-- ============================================================
-- Anvaya Home — Product Prices Migration
-- Run once in Supabase → SQL Editor → New query
-- ============================================================


-- 1. Add price_tier to dealers (idempotent)
alter table public.dealers
  add column if not exists price_tier text not null default 'standard';

do $$ begin
  alter table public.dealers
    add constraint dealers_price_tier_check
    check (price_tier in ('standard', 'standard_transport', 'new_dealer'));
exception when duplicate_object then null;
end $$;

-- 2. Admin UPDATE policy on dealers
do $$ begin
  create policy "Admins update dealer profiles"
    on public.dealers for update
    using (public.is_admin());
exception when duplicate_object then null;
end $$;


-- 3. Add unique constraint to product_configs (enables idempotent inserts)
do $$ begin
  alter table public.product_configs
    add constraint product_configs_product_id_config_name_key
    unique (product_id, config_name);
exception when duplicate_object then null;
end $$;


-- 4. Create product_prices table
create table if not exists public.product_prices (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  tier       text not null check (tier in ('standard', 'standard_transport', 'new_dealer')),
  price      integer not null check (price > 0),
  unique (product_id, tier)
);

alter table public.product_prices enable row level security;

-- Dealers read only their own tier; admins read all
do $$ begin
  create policy "Dealers read own tier prices"
    on public.product_prices for select
    to authenticated
    using (
      tier = (select price_tier from public.dealers where id = auth.uid())
      or public.is_admin()
    );
exception when duplicate_object then null;
end $$;

-- Admins full CRUD
do $$ begin
  create policy "Admins manage prices"
    on public.product_prices for all
    using (public.is_admin())
    with check (public.is_admin());
exception when duplicate_object then null;
end $$;


-- 5. Admin policies on products and product_configs
do $$ begin
  create policy "Admins manage products"
    on public.products for all
    using (public.is_admin())
    with check (public.is_admin());
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "Admins manage product configs"
    on public.product_configs for all
    using (public.is_admin())
    with check (public.is_admin());
exception when duplicate_object then null;
end $$;


-- ============================================================
-- 6. Fix sofa product names (old dummy names → real names)
-- ============================================================
update public.products set name = 'Oris'     where sku = 'AH-SF-001';
update public.products set name = 'Cove'     where sku = 'AH-SF-002';
update public.products set name = 'Prestige' where sku = 'AH-SF-003';
update public.products set name = 'Amaze'    where sku = 'AH-SF-004';


-- 7. Standardise configs for existing sofas (delete old, insert canonical set)
delete from public.product_configs
where product_id in (
  select id from public.products
  where sku in ('AH-SF-001','AH-SF-002','AH-SF-003','AH-SF-004')
);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order
from public.products p
cross join (values
  ('2 Seater',   1),
  ('3 Seater',   2),
  ('3+1+1 Set',  3),
  ('L-Type',     4),
  ('U-Type',     5)
) as c(config_name, sort_order)
where p.sku in ('AH-SF-001','AH-SF-002','AH-SF-003','AH-SF-004');


-- 8. Insert the 8 missing sofas (idempotent)
insert into public.products (name, sku, category, icon, base_price) values
  ('Oracle',   'AH-SF-005', 'sofas', '🛋️', 31500),
  ('Aurelio',  'AH-SF-006', 'sofas', '🛋️', 33000),
  ('Nova',     'AH-SF-007', 'sofas', '🛋️', 31500),
  ('Linea',    'AH-SF-008', 'sofas', '🛋️', 33000),
  ('Nova Neo', 'AH-SF-009', 'sofas', '🛋️', 33000),
  ('Forma',    'AH-SF-010', 'sofas', '🛋️', 30000),
  ('Atlas',    'AH-SF-011', 'sofas', '🛋️', 31500),
  ('Axis',     'AH-SF-012', 'sofas', '🛋️', 30000)
on conflict (sku) do update set name = excluded.name, base_price = excluded.base_price;

-- Configs for the new sofas
insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order
from public.products p
cross join (values
  ('2 Seater',   1),
  ('3 Seater',   2),
  ('3+1+1 Set',  3),
  ('L-Type',     4),
  ('U-Type',     5)
) as c(config_name, sort_order)
where p.sku in ('AH-SF-005','AH-SF-006','AH-SF-007','AH-SF-008','AH-SF-009','AH-SF-010','AH-SF-011','AH-SF-012')
on conflict (product_id, config_name) do nothing;


-- ============================================================
-- 9. Seed all prices (upsert — safe to re-run)
-- ============================================================
insert into public.product_prices (product_id, tier, price)
select p.id, v.tier, v.price
from public.products p
join (values
  -- SOFAS
  ('AH-SF-001','standard',28500),           ('AH-SF-001','standard_transport',30000), ('AH-SF-001','new_dealer',34000),
  ('AH-SF-002','standard',28500),           ('AH-SF-002','standard_transport',30000), ('AH-SF-002','new_dealer',34000),
  ('AH-SF-003','standard',28500),           ('AH-SF-003','standard_transport',30000), ('AH-SF-003','new_dealer',34000),
  ('AH-SF-004','standard',28500),           ('AH-SF-004','standard_transport',30000), ('AH-SF-004','new_dealer',34000),
  ('AH-SF-005','standard',30000),           ('AH-SF-005','standard_transport',31500), ('AH-SF-005','new_dealer',35500),
  ('AH-SF-006','standard',31500),           ('AH-SF-006','standard_transport',33000), ('AH-SF-006','new_dealer',37000),
  ('AH-SF-007','standard',30000),           ('AH-SF-007','standard_transport',31500), ('AH-SF-007','new_dealer',35500),
  ('AH-SF-008','standard',31500),           ('AH-SF-008','standard_transport',33000), ('AH-SF-008','new_dealer',37000),
  ('AH-SF-009','standard',31500),           ('AH-SF-009','standard_transport',33000), ('AH-SF-009','new_dealer',37000),
  ('AH-SF-010','standard',28500),           ('AH-SF-010','standard_transport',30000), ('AH-SF-010','new_dealer',34000),
  ('AH-SF-011','standard',30000),           ('AH-SF-011','standard_transport',31500), ('AH-SF-011','new_dealer',35500),
  ('AH-SF-012','standard',28500),           ('AH-SF-012','standard_transport',30000), ('AH-SF-012','new_dealer',34000),
  -- CHAIRS
  ('AH-CH-001','standard',12000),           ('AH-CH-001','standard_transport',13500), ('AH-CH-001','new_dealer',13500),
  ('AH-CH-002','standard',18000),           ('AH-CH-002','standard_transport',19500), ('AH-CH-002','new_dealer',20000),
  ('AH-CH-003','standard',22000),           ('AH-CH-003','standard_transport',23500), ('AH-CH-003','new_dealer',24500),
  ('AH-CH-004','standard',15000),           ('AH-CH-004','standard_transport',16500), ('AH-CH-004','new_dealer',17000),
  -- DINING
  ('AH-DT-001','standard',45000),           ('AH-DT-001','standard_transport',47000), ('AH-DT-001','new_dealer',50500),
  ('AH-DT-002','standard',62000),           ('AH-DT-002','standard_transport',64000), ('AH-DT-002','new_dealer',69500),
  ('AH-DT-003','standard',55000),           ('AH-DT-003','standard_transport',57000), ('AH-DT-003','new_dealer',61500),
  -- BEDS
  ('AH-BD-001','standard',32000),           ('AH-BD-001','standard_transport',34000), ('AH-BD-001','new_dealer',35500),
  ('AH-BD-002','standard',48000),           ('AH-BD-002','standard_transport',50000), ('AH-BD-002','new_dealer',54000),
  ('AH-BD-003','standard',28000),           ('AH-BD-003','standard_transport',30000), ('AH-BD-003','new_dealer',31500),
  ('AH-BD-004','standard',65000),           ('AH-BD-004','standard_transport',67000), ('AH-BD-004','new_dealer',73000),
  -- MATTRESSES
  ('AH-MT-001','standard',18000),           ('AH-MT-001','standard_transport',19500), ('AH-MT-001','new_dealer',20000),
  ('AH-MT-002','standard',28000),           ('AH-MT-002','standard_transport',29500), ('AH-MT-002','new_dealer',31500),
  ('AH-MT-003','standard',42000),           ('AH-MT-003','standard_transport',43500), ('AH-MT-003','new_dealer',47000),
  -- STORAGE
  ('AH-ST-001','standard',38000),           ('AH-ST-001','standard_transport',40000), ('AH-ST-001','new_dealer',42500),
  ('AH-ST-002','standard',22000),           ('AH-ST-002','standard_transport',23500), ('AH-ST-002','new_dealer',24500),
  ('AH-ST-003','standard',14000),           ('AH-ST-003','standard_transport',15500), ('AH-ST-003','new_dealer',15500),
  ('AH-ST-004','standard',28000),           ('AH-ST-004','standard_transport',29500), ('AH-ST-004','new_dealer',31500)
) as v(sku, tier, price) on p.sku = v.sku
on conflict (product_id, tier) do update set price = excluded.price;
