-- Allow dealers to insert/upsert their own profile row
do $$ begin
  create policy "Dealers insert own profile"
    on public.dealers for insert
    with check (auth.uid() = id);
exception when duplicate_object then null;
end $$;

-- Auto-create a placeholder dealer profile when a new user signs up.
-- Admins are excluded automatically (they never appear in the dealers table).
create or replace function public.handle_new_dealer()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Only create if not already an admin
  if not exists (select 1 from public.admins where user_id = new.id) then
    insert into public.dealers (id, business_name, email)
    values (new.id, split_part(new.email, '@', 1), new.email)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_dealer();
