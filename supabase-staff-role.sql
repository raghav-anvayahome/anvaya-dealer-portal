-- Add role column to admins table
-- Existing rows default to 'admin' so nothing breaks
alter table public.admins
  add column if not exists role text not null default 'admin'
  check (role in ('admin', 'staff'));

-- To add a staff member:
-- insert into public.admins (user_id, role) values ('<uuid>', 'staff');
