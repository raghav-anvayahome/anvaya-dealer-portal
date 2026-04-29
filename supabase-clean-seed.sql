-- ============================================================
-- Anvaya Home — Targeted cleanup + exact seed
-- Preserves existing sofa products and their uploaded images.
-- Run in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Clear all orders and custom requests
delete from public.custom_requests;
delete from public.order_items;
delete from public.orders;

-- 2. Delete every product NOT in the confirmed list
--    (cascades to their product_configs and config_prices automatically)
delete from public.products
where name not in (
  'Oris','Cove','Prestige','Amaze','Oracle',
  'Aurelio','Nova','Linea','Nova Neo','Forma','Atlas','Axis'
);

-- 3. Insert any products from the list that don't exist yet
--    (skips rows where the name already exists — preserves image_url)
insert into public.products (name, sku, category, icon, is_active)
select v.name, v.sku, v.category, v.icon, v.is_active
from (values
  ('Oris',     'SOFA-ORS', 'sofas', '🛋️', true),
  ('Cove',     'SOFA-COV', 'sofas', '🛋️', true),
  ('Prestige', 'SOFA-PRS', 'sofas', '🛋️', true),
  ('Amaze',    'SOFA-AMZ', 'sofas', '🛋️', true),
  ('Oracle',   'SOFA-ORC', 'sofas', '🛋️', true),
  ('Aurelio',  'SOFA-AUR', 'sofas', '🛋️', true),
  ('Nova',     'SOFA-NVA', 'sofas', '🛋️', true),
  ('Linea',    'SOFA-LNA', 'sofas', '🛋️', true),
  ('Nova Neo', 'SOFA-NNO', 'sofas', '🛋️', true),
  ('Forma',    'SOFA-FRM', 'sofas', '🛋️', true),
  ('Atlas',    'SOFA-ATL', 'sofas', '🛋️', true),
  ('Axis',     'SOFA-AXS', 'sofas', '🛋️', true)
) as v(name, sku, category, icon, is_active)
where not exists (
  select 1 from public.products p where p.name = v.name
);

-- 4. Wipe and re-seed config_options library with exactly the 6 configs
delete from public.config_options;
insert into public.config_options (name) values
  ('3+1+1 Set'),
  ('1 Seater'),
  ('2 Seater'),
  ('3 Seater'),
  ('4 Seater'),
  ('3+2 Sofa Set');

-- 5. Wipe existing configs for all 12 products and re-insert correct ones
delete from public.product_configs
where product_id in (
  select id from public.products where category = 'sofas'
);

insert into public.product_configs (product_id, config_name, sort_order)
select p.id, c.name, c.sort_order
from public.products p
cross join (values
  ('3+1+1 Set',    1),
  ('1 Seater',     2),
  ('2 Seater',     3),
  ('3 Seater',     4),
  ('4 Seater',     5),
  ('3+2 Sofa Set', 6)
) as c(name, sort_order)
where p.category = 'sofas';

-- 6. Seed all prices
insert into public.config_prices (config_id, tier, price)
select pc.id, 'standard', prices.price
from public.product_configs pc
join public.products p on p.id = pc.product_id
join (values
  ('Oris',     '3+1+1 Set',    45000),
  ('Oris',     '1 Seater',     12000),
  ('Oris',     '2 Seater',     21000),
  ('Oris',     '3 Seater',     31000),
  ('Oris',     '4 Seater',     41000),
  ('Oris',     '3+2 Sofa Set', 42000),

  ('Cove',     '3+1+1 Set',    45000),
  ('Cove',     '1 Seater',     12000),
  ('Cove',     '2 Seater',     20000),
  ('Cove',     '3 Seater',     28000),
  ('Cove',     '4 Seater',     36000),
  ('Cove',     '3+2 Sofa Set', 42000),

  ('Prestige', '3+1+1 Set',    45000),
  ('Prestige', '1 Seater',     12000),
  ('Prestige', '2 Seater',     20000),
  ('Prestige', '3 Seater',     28000),
  ('Prestige', '4 Seater',     36000),
  ('Prestige', '3+2 Sofa Set', 42000),

  ('Amaze',    '3+1+1 Set',    45000),
  ('Amaze',    '1 Seater',     12000),
  ('Amaze',    '2 Seater',     20000),
  ('Amaze',    '3 Seater',     28000),
  ('Amaze',    '4 Seater',     36000),
  ('Amaze',    '3+2 Sofa Set', 42000),

  ('Oracle',   '3+1+1 Set',    48000),
  ('Oracle',   '1 Seater',     12000),
  ('Oracle',   '2 Seater',     21000),
  ('Oracle',   '3 Seater',     30000),
  ('Oracle',   '4 Seater',     39000),
  ('Oracle',   '3+2 Sofa Set', 45000),

  ('Aurelio',  '3+1+1 Set',    50000),
  ('Aurelio',  '1 Seater',     13000),
  ('Aurelio',  '2 Seater',     22000),
  ('Aurelio',  '3 Seater',     31000),
  ('Aurelio',  '4 Seater',     41000),
  ('Aurelio',  '3+2 Sofa Set', 47000),

  ('Nova',     '3+1+1 Set',    48000),
  ('Nova',     '1 Seater',     12000),
  ('Nova',     '2 Seater',     21000),
  ('Nova',     '3 Seater',     30000),
  ('Nova',     '4 Seater',     39000),
  ('Nova',     '3+2 Sofa Set', 45000),

  ('Linea',    '3+1+1 Set',    50000),
  ('Linea',    '1 Seater',     13000),
  ('Linea',    '2 Seater',     22000),
  ('Linea',    '3 Seater',     31000),
  ('Linea',    '4 Seater',     41000),
  ('Linea',    '3+2 Sofa Set', 47000),

  ('Nova Neo', '3+1+1 Set',    50000),
  ('Nova Neo', '1 Seater',     13000),
  ('Nova Neo', '2 Seater',     22000),
  ('Nova Neo', '3 Seater',     31000),
  ('Nova Neo', '4 Seater',     41000),
  ('Nova Neo', '3+2 Sofa Set', 47000),

  ('Forma',    '3+1+1 Set',    45000),
  ('Forma',    '1 Seater',     12000),
  ('Forma',    '2 Seater',     20000),
  ('Forma',    '3 Seater',     28000),
  ('Forma',    '4 Seater',     36000),
  ('Forma',    '3+2 Sofa Set', 42000),

  ('Atlas',    '3+1+1 Set',    48000),
  ('Atlas',    '1 Seater',     12000),
  ('Atlas',    '2 Seater',     21000),
  ('Atlas',    '3 Seater',     30000),
  ('Atlas',    '4 Seater',     39000),
  ('Atlas',    '3+2 Sofa Set', 45000),

  ('Axis',     '3+1+1 Set',    45000),
  ('Axis',     '1 Seater',     12000),
  ('Axis',     '2 Seater',     20000),
  ('Axis',     '3 Seater',     28000),
  ('Axis',     '4 Seater',     36000),
  ('Axis',     '3+2 Sofa Set', 42000)
) as prices(product_name, config_name, price)
on p.name = prices.product_name and pc.config_name = prices.config_name;
