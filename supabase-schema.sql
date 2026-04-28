-- ============================================================
-- Anvaya Home Dealer Portal — Database Schema
-- Run this entire file in Supabase → SQL Editor → New query
-- ============================================================


-- 1. DEALERS
-- Stores business info for each dealer account.
-- Linked to Supabase Auth (auth.users) by the same UUID.
create table if not exists public.dealers (
  id          uuid primary key references auth.users(id) on delete cascade,
  business_name text not null,
  contact_name  text,
  email         text,
  phone         text,
  city          text,
  is_active     boolean default true,
  created_at    timestamptz default now()
);

alter table public.dealers enable row level security;

-- Dealers can only read/update their own profile
create policy "Dealers read own profile"
  on public.dealers for select
  using (auth.uid() = id);

create policy "Dealers update own profile"
  on public.dealers for update
  using (auth.uid() = id);


-- 2. PRODUCTS
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  sku         text unique not null,
  category    text not null, -- sofas | chairs | dining | beds | mattresses | storage
  icon        text,
  base_price  integer not null, -- in INR, no decimals
  description text,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

alter table public.products enable row level security;

-- All authenticated users (dealers + admins) can view products
create policy "Authenticated users can view products"
  on public.products for select
  to authenticated
  using (true);


-- 3. PRODUCT CONFIGURATIONS
create table if not exists public.product_configs (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  config_name text not null,
  sort_order  integer default 0
);

alter table public.product_configs enable row level security;

create policy "Authenticated users can view configs"
  on public.product_configs for select
  to authenticated
  using (true);


-- 4. FABRICS
create table if not exists public.fabrics (
  id        uuid primary key default gen_random_uuid(),
  name      text not null,
  code      text unique not null,
  color_hex text not null,
  is_active boolean default true
);

alter table public.fabrics enable row level security;

create policy "Authenticated users can view fabrics"
  on public.fabrics for select
  to authenticated
  using (true);


-- 5. ORDERS
create table if not exists public.orders (
  id           uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  dealer_id    uuid not null references auth.users(id),
  status       text not null default 'pending',
    -- pending → confirmed → in_production → quality_check → dispatched
  subtotal     integer not null,
  gst          integer not null,
  total        integer not null,
  notes        text,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

alter table public.orders enable row level security;

-- Dealers can view only their own orders
create policy "Dealers view own orders"
  on public.orders for select
  using (auth.uid() = dealer_id);

-- Dealers can create orders
create policy "Dealers create orders"
  on public.orders for insert
  with check (auth.uid() = dealer_id);


-- 6. ORDER ITEMS
create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  product_id   uuid references public.products(id),
  product_name text not null, -- stored so history is preserved even if product changes
  product_sku  text not null,
  config_name  text not null,
  fabric_name  text not null,
  fabric_code  text not null,
  quantity     integer not null default 1,
  unit_price   integer not null,
  line_total   integer not null
);

alter table public.order_items enable row level security;

-- Dealers can view items for their own orders
create policy "Dealers view own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
      and orders.dealer_id = auth.uid()
    )
  );

create policy "Dealers create order items"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
      and orders.dealer_id = auth.uid()
    )
  );


-- ============================================================
-- SEED DATA — Products, Configurations, and Fabrics
-- ============================================================

-- SOFAS
insert into public.products (name, sku, category, icon, base_price) values
  ('Avalon',   'AH-SF-001', 'sofas', '🛋️', 28000),
  ('Cascade',  'AH-SF-002', 'sofas', '🛋️', 34000),
  ('Meridian', 'AH-SF-003', 'sofas', '🛋️', 42000),
  ('Solace',   'AH-SF-004', 'sofas', '🛋️', 38000);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order from public.products p
join (values
  ('AH-SF-001', '1 Seater',   1), ('AH-SF-001', '2 Seater',   2),
  ('AH-SF-001', '3 Seater',   3), ('AH-SF-001', '3+1+1 Set',  4),
  ('AH-SF-001', 'L-Type',     5), ('AH-SF-001', 'U-Type',     6),
  ('AH-SF-002', '2 Seater',   1), ('AH-SF-002', '3 Seater',   2),
  ('AH-SF-002', '3+1+1 Set',  3), ('AH-SF-002', 'L-Type',     4),
  ('AH-SF-003', '1 Seater',   1), ('AH-SF-003', '3 Seater',   2),
  ('AH-SF-003', 'L-Type',     3),
  ('AH-SF-004', '3 Seater',   1), ('AH-SF-004', '3+1+1 Set',  2),
  ('AH-SF-004', 'U-Type',     3)
) as c(sku, config_name, sort_order) on p.sku = c.sku;

-- CHAIRS
insert into public.products (name, sku, category, icon, base_price) values
  ('Alto Accent',     'AH-CH-001', 'chairs', '🪑', 12000),
  ('Lounge Club',     'AH-CH-002', 'chairs', '🪑', 18000),
  ('Wingback Classic','AH-CH-003', 'chairs', '🪑', 22000),
  ('Barrel Round',    'AH-CH-004', 'chairs', '🪑', 15000);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order from public.products p
join (values
  ('AH-CH-001', 'Single',      1), ('AH-CH-001', 'Set of 2',   2),
  ('AH-CH-002', 'Single',      1), ('AH-CH-002', 'With Ottoman',2),
  ('AH-CH-003', 'Single',      1), ('AH-CH-003', 'Set of 2',   2),
  ('AH-CH-004', 'Single',      1), ('AH-CH-004', 'Set of 2',   2),
  ('AH-CH-004', 'Set of 4',    3)
) as c(sku, config_name, sort_order) on p.sku = c.sku;

-- DINING TABLES
insert into public.products (name, sku, category, icon, base_price) values
  ('Harvest 4-Seat',  'AH-DT-001', 'dining', '🍽️', 45000),
  ('Rustica 6-Seat',  'AH-DT-002', 'dining', '🍽️', 62000),
  ('Atlas Extendable','AH-DT-003', 'dining', '🍽️', 55000);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order from public.products p
join (values
  ('AH-DT-001', 'Table Only',       1), ('AH-DT-001', 'Table + 4 Chairs', 2),
  ('AH-DT-001', 'Table + 6 Chairs', 3),
  ('AH-DT-002', 'Table Only',       1), ('AH-DT-002', 'Table + 6 Chairs', 2),
  ('AH-DT-002', 'Table + 8 Chairs', 3),
  ('AH-DT-003', '4 to 6 Seater',   1), ('AH-DT-003', '6 to 8 Seater',   2)
) as c(sku, config_name, sort_order) on p.sku = c.sku;

-- BEDS
insert into public.products (name, sku, category, icon, base_price) values
  ('Serene Storage',    'AH-BD-001', 'beds', '🛏️', 32000),
  ('Plush Upholstered', 'AH-BD-002', 'beds', '🛏️', 48000),
  ('Platform Slim',     'AH-BD-003', 'beds', '🛏️', 28000),
  ('Canopy Classic',    'AH-BD-004', 'beds', '🛏️', 65000);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order from public.products p
join (values
  ('AH-BD-001', 'Single',    1), ('AH-BD-001', 'Double',    2),
  ('AH-BD-001', 'Queen',     3), ('AH-BD-001', 'King',      4),
  ('AH-BD-002', 'Queen',     1), ('AH-BD-002', 'King',      2),
  ('AH-BD-002', 'Super King',3),
  ('AH-BD-003', 'Double',    1), ('AH-BD-003', 'Queen',     2),
  ('AH-BD-003', 'King',      3),
  ('AH-BD-004', 'Queen',     1), ('AH-BD-004', 'King',      2)
) as c(sku, config_name, sort_order) on p.sku = c.sku;

-- MATTRESSES
insert into public.products (name, sku, category, icon, base_price) values
  ('Ortho Firm',          'AH-MT-001', 'mattresses', '🛌', 18000),
  ('Memory Cloud',        'AH-MT-002', 'mattresses', '🛌', 28000),
  ('Pocket Spring Luxury','AH-MT-003', 'mattresses', '🛌', 42000);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order from public.products p
join (values
  ('AH-MT-001', 'Single 75×36', 1), ('AH-MT-001', 'Double 75×48', 2),
  ('AH-MT-001', 'Queen 78×60',  3), ('AH-MT-001', 'King 78×72',   4),
  ('AH-MT-002', 'Double 75×48', 1), ('AH-MT-002', 'Queen 78×60',  2),
  ('AH-MT-002', 'King 78×72',   3),
  ('AH-MT-003', 'Queen 78×60',  1), ('AH-MT-003', 'King 78×72',   2),
  ('AH-MT-003', 'Super King 78×84', 3)
) as c(sku, config_name, sort_order) on p.sku = c.sku;

-- STORAGE
insert into public.products (name, sku, category, icon, base_price) values
  ('Horizon Wardrobe', 'AH-ST-001', 'storage', '🗄️', 38000),
  ('Media Console',    'AH-ST-002', 'storage', '📺', 22000),
  ('Bookshelf Open',   'AH-ST-003', 'storage', '📚', 14000),
  ('Sideboard',        'AH-ST-004', 'storage', '🪵', 28000);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.config_name, c.sort_order from public.products p
join (values
  ('AH-ST-001', '2 Door',         1), ('AH-ST-001', '3 Door',         2),
  ('AH-ST-001', '4 Door Sliding', 3),
  ('AH-ST-002', '120cm', 1), ('AH-ST-002', '150cm', 2), ('AH-ST-002', '180cm', 3),
  ('AH-ST-003', '3 Shelf', 1), ('AH-ST-003', '5 Shelf', 2),
  ('AH-ST-004', '2 Door',  1), ('AH-ST-004', '4 Door',  2)
) as c(sku, config_name, sort_order) on p.sku = c.sku;

-- FABRICS
insert into public.fabrics (name, code, color_hex) values
  ('Ivory Linen', 'LN-101', '#F5F0E8'),
  ('Slate Grey',  'VL-204', '#8A9BAE'),
  ('Bark Brown',  'LT-315', '#8B6F4E'),
  ('Sage Green',  'VT-088', '#8BA888'),
  ('Midnight',    'VL-550', '#2C3551'),
  ('Blush Rose',  'WV-212', '#D4A5A5'),
  ('Camel Buff',  'LT-280', '#C4924A'),
  ('Charcoal',    'VT-660', '#4A4A4A'),
  ('Cloud White', 'WV-010', '#EEE8DC');
