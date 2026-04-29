-- Additional one-off discount on admin-created orders
alter table public.orders
  add column if not exists additional_discount_pct  numeric(5,2) default 0,
  add column if not exists additional_discount_amt  integer      default 0;
