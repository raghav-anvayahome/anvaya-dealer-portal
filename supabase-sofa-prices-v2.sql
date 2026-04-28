-- ============================================================
-- Anvaya Home — Updated sofa list prices (v2)
-- All values are already multiples of 100 — no rounding applied
-- Run in Supabase → SQL Editor → New query
-- ============================================================

do $$
declare
  rec    record;
  p_id   uuid;
  cfg_id uuid;
begin
  for rec in (
    select * from (values
      ('Oris',     '3+1+1 Set',    0, 45000),
      ('Oris',     '1 Seater',     1, 12000),
      ('Oris',     '2 Seater',     2, 21000),
      ('Oris',     '3 Seater',     3, 31000),
      ('Oris',     '4 Seater',     4, 41000),
      ('Oris',     '3+2 Sofa Set', 5, 42000),

      ('Cove',     '3+1+1 Set',    0, 45000),
      ('Cove',     '1 Seater',     1, 12000),
      ('Cove',     '2 Seater',     2, 20000),
      ('Cove',     '3 Seater',     3, 28000),
      ('Cove',     '4 Seater',     4, 36000),
      ('Cove',     '3+2 Sofa Set', 5, 42000),

      ('Prestige', '3+1+1 Set',    0, 45000),
      ('Prestige', '1 Seater',     1, 12000),
      ('Prestige', '2 Seater',     2, 20000),
      ('Prestige', '3 Seater',     3, 28000),
      ('Prestige', '4 Seater',     4, 36000),
      ('Prestige', '3+2 Sofa Set', 5, 42000),

      ('Amaze',    '3+1+1 Set',    0, 45000),
      ('Amaze',    '1 Seater',     1, 12000),
      ('Amaze',    '2 Seater',     2, 20000),
      ('Amaze',    '3 Seater',     3, 28000),
      ('Amaze',    '4 Seater',     4, 36000),
      ('Amaze',    '3+2 Sofa Set', 5, 42000),

      ('Oracle',   '3+1+1 Set',    0, 48000),
      ('Oracle',   '1 Seater',     1, 12000),
      ('Oracle',   '2 Seater',     2, 21000),
      ('Oracle',   '3 Seater',     3, 30000),
      ('Oracle',   '4 Seater',     4, 39000),
      ('Oracle',   '3+2 Sofa Set', 5, 45000),

      ('Aurelio',  '3+1+1 Set',    0, 50000),
      ('Aurelio',  '1 Seater',     1, 13000),
      ('Aurelio',  '2 Seater',     2, 22000),
      ('Aurelio',  '3 Seater',     3, 31000),
      ('Aurelio',  '4 Seater',     4, 41000),
      ('Aurelio',  '3+2 Sofa Set', 5, 47000),

      ('Nova',     '3+1+1 Set',    0, 48000),
      ('Nova',     '1 Seater',     1, 12000),
      ('Nova',     '2 Seater',     2, 21000),
      ('Nova',     '3 Seater',     3, 30000),
      ('Nova',     '4 Seater',     4, 39000),
      ('Nova',     '3+2 Sofa Set', 5, 45000),

      ('Linea',    '3+1+1 Set',    0, 50000),
      ('Linea',    '1 Seater',     1, 13000),
      ('Linea',    '2 Seater',     2, 22000),
      ('Linea',    '3 Seater',     3, 31000),
      ('Linea',    '4 Seater',     4, 41000),
      ('Linea',    '3+2 Sofa Set', 5, 47000),

      ('Nova Neo', '3+1+1 Set',    0, 50000),
      ('Nova Neo', '1 Seater',     1, 13000),
      ('Nova Neo', '2 Seater',     2, 22000),
      ('Nova Neo', '3 Seater',     3, 31000),
      ('Nova Neo', '4 Seater',     4, 41000),
      ('Nova Neo', '3+2 Sofa Set', 5, 47000),

      ('Forma',    '3+1+1 Set',    0, 45000),
      ('Forma',    '1 Seater',     1, 12000),
      ('Forma',    '2 Seater',     2, 20000),
      ('Forma',    '3 Seater',     3, 28000),
      ('Forma',    '4 Seater',     4, 36000),
      ('Forma',    '3+2 Sofa Set', 5, 42000),

      ('Atlas',    '3+1+1 Set',    0, 48000),
      ('Atlas',    '1 Seater',     1, 12000),
      ('Atlas',    '2 Seater',     2, 21000),
      ('Atlas',    '3 Seater',     3, 30000),
      ('Atlas',    '4 Seater',     4, 39000),
      ('Atlas',    '3+2 Sofa Set', 5, 45000),

      ('Axis',     '3+1+1 Set',    0, 45000),
      ('Axis',     '1 Seater',     1, 12000),
      ('Axis',     '2 Seater',     2, 20000),
      ('Axis',     '3 Seater',     3, 28000),
      ('Axis',     '4 Seater',     4, 36000),
      ('Axis',     '3+2 Sofa Set', 5, 42000)
    ) as t(model, config_name, sort_order, price)
  )
  loop
    select id into p_id from public.products where name = rec.model;
    if p_id is null then continue; end if;

    select id into cfg_id from public.product_configs
    where product_id = p_id and config_name = rec.config_name;

    if cfg_id is null then
      insert into public.product_configs (product_id, config_name, sort_order)
      values (p_id, rec.config_name, rec.sort_order)
      returning id into cfg_id;
    end if;

    insert into public.config_prices (config_id, tier, price)
    values (cfg_id, 'standard', rec.price)
    on conflict (config_id, tier) do update set price = excluded.price;
  end loop;
end $$;
