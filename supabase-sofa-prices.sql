-- ============================================================
-- Anvaya Home — Sofa model configs & list prices
-- Run in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Ensure all config names exist in the library
insert into public.config_options (name) values
  ('3+1+1 Set'),
  ('1 Seater'),
  ('2 Seater'),
  ('3 Seater'),
  ('4 Seater'),
  ('3+2 Sofa Set')
on conflict (name) do nothing;

-- 2. Upsert configs and list prices for every sofa model
-- Note: prices with non-100 values have been rounded to nearest 100
--   7875 → 7900 | 13750 → 13800 | 19625 → 19600
--   8250 → 8300 | 20750 → 20800
do $$
declare
  rec    record;
  p_id   uuid;
  cfg_id uuid;
begin
  for rec in (
    select * from (values
      -- model          config            sort  price
      ('Oris',     '3+1+1 Set',    0, 30000),
      ('Oris',     '1 Seater',     1,  7500),
      ('Oris',     '2 Seater',     2, 14000),
      ('Oris',     '3 Seater',     3, 20500),
      ('Oris',     '4 Seater',     4, 27000),
      ('Oris',     '3+2 Sofa Set', 5, 28000),

      ('Cove',     '3+1+1 Set',    0, 30000),
      ('Cove',     '1 Seater',     1,  7500),
      ('Cove',     '2 Seater',     2, 13000),
      ('Cove',     '3 Seater',     3, 18500),
      ('Cove',     '4 Seater',     4, 24000),
      ('Cove',     '3+2 Sofa Set', 5, 28000),

      ('Prestige', '3+1+1 Set',    0, 30000),
      ('Prestige', '1 Seater',     1,  7500),
      ('Prestige', '2 Seater',     2, 13000),
      ('Prestige', '3 Seater',     3, 18500),
      ('Prestige', '4 Seater',     4, 24000),
      ('Prestige', '3+2 Sofa Set', 5, 28000),

      ('Amaze',    '3+1+1 Set',    0, 30000),
      ('Amaze',    '1 Seater',     1,  7500),
      ('Amaze',    '2 Seater',     2, 13000),
      ('Amaze',    '3 Seater',     3, 18500),
      ('Amaze',    '4 Seater',     4, 24000),
      ('Amaze',    '3+2 Sofa Set', 5, 28000),

      ('Oracle',   '3+1+1 Set',    0, 31500),
      ('Oracle',   '1 Seater',     1,  7900),
      ('Oracle',   '2 Seater',     2, 13800),
      ('Oracle',   '3 Seater',     3, 19600),
      ('Oracle',   '4 Seater',     4, 25500),
      ('Oracle',   '3+2 Sofa Set', 5, 29500),

      ('Aurelio',  '3+1+1 Set',    0, 33000),
      ('Aurelio',  '1 Seater',     1,  8300),
      ('Aurelio',  '2 Seater',     2, 14500),
      ('Aurelio',  '3 Seater',     3, 20800),
      ('Aurelio',  '4 Seater',     4, 27000),
      ('Aurelio',  '3+2 Sofa Set', 5, 31000),

      ('Nova',     '3+1+1 Set',    0, 31500),
      ('Nova',     '1 Seater',     1,  7900),
      ('Nova',     '2 Seater',     2, 13800),
      ('Nova',     '3 Seater',     3, 19600),
      ('Nova',     '4 Seater',     4, 25500),
      ('Nova',     '3+2 Sofa Set', 5, 29500),

      ('Linea',    '3+1+1 Set',    0, 33000),
      ('Linea',    '1 Seater',     1,  8300),
      ('Linea',    '2 Seater',     2, 14500),
      ('Linea',    '3 Seater',     3, 20800),
      ('Linea',    '4 Seater',     4, 27000),
      ('Linea',    '3+2 Sofa Set', 5, 31000),

      ('Nova Neo', '3+1+1 Set',    0, 33000),
      ('Nova Neo', '1 Seater',     1,  8300),
      ('Nova Neo', '2 Seater',     2, 14500),
      ('Nova Neo', '3 Seater',     3, 20800),
      ('Nova Neo', '4 Seater',     4, 27000),
      ('Nova Neo', '3+2 Sofa Set', 5, 31000),

      ('Forma',    '3+1+1 Set',    0, 30000),
      ('Forma',    '1 Seater',     1,  7500),
      ('Forma',    '2 Seater',     2, 13000),
      ('Forma',    '3 Seater',     3, 18500),
      ('Forma',    '4 Seater',     4, 24000),
      ('Forma',    '3+2 Sofa Set', 5, 28000),

      ('Atlas',    '3+1+1 Set',    0, 31500),
      ('Atlas',    '1 Seater',     1,  7900),
      ('Atlas',    '2 Seater',     2, 13800),
      ('Atlas',    '3 Seater',     3, 19600),
      ('Atlas',    '4 Seater',     4, 25500),
      ('Atlas',    '3+2 Sofa Set', 5, 29500),

      ('Axis',     '3+1+1 Set',    0, 30000),
      ('Axis',     '1 Seater',     1,  7500),
      ('Axis',     '2 Seater',     2, 13000),
      ('Axis',     '3 Seater',     3, 18500),
      ('Axis',     '4 Seater',     4, 24000),
      ('Axis',     '3+2 Sofa Set', 5, 28000)
    ) as t(model, config_name, sort_order, price)
  )
  loop
    select id into p_id from public.products where name = rec.model;
    if p_id is null then continue; end if;

    -- get existing config row
    select id into cfg_id from public.product_configs
    where product_id = p_id and config_name = rec.config_name;

    if cfg_id is null then
      insert into public.product_configs (product_id, config_name, sort_order)
      values (p_id, rec.config_name, rec.sort_order)
      returning id into cfg_id;
    else
      update public.product_configs set sort_order = rec.sort_order where id = cfg_id;
    end if;

    insert into public.config_prices (config_id, tier, price)
    values (cfg_id, 'standard', rec.price)
    on conflict (config_id, tier) do update set price = excluded.price;
  end loop;
end $$;
