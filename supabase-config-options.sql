-- ============================================================
-- Anvaya Home — Configuration Options Library
-- Run once in Supabase → SQL Editor → New query
-- ============================================================

-- 1. Master list of valid configuration names
create table if not exists public.config_options (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  sort_order integer not null default 0
);

alter table public.config_options enable row level security;

-- All logged-in users can read (needed for the product dropdown)
do $$ begin
  create policy "Authenticated users read config options"
    on public.config_options for select
    to authenticated
    using (true);
exception when duplicate_object then null;
end $$;

-- Admins can add / rename / delete options
do $$ begin
  create policy "Admins manage config options"
    on public.config_options for all
    using (public.is_admin())
    with check (public.is_admin());
exception when duplicate_object then null;
end $$;


-- 2. Seed from every distinct config name already in the database
insert into public.config_options (name)
select distinct config_name
from   public.product_configs
order  by config_name
on conflict (name) do nothing;
