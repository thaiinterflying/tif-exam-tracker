-- TIF Exam Tracker — Supabase schema, RLS and Storage setup.
-- Run this whole file once in Supabase Dashboard → SQL Editor.
--
-- Initial production phase: staff/admin only. Student sign-in is not enabled.
-- The browser app uses only the publishable key. NEVER put a service_role key
-- in the browser app or in supabase-config.js.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'student' check (role in ('admin', 'staff', 'student')),
  student_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_student_id_idx on public.profiles(student_id);

create table if not exists public.students (
  id text primary key,
  name text not null,
  email text not null unique,
  course text not null,
  exam_types text[] not null default '{}',
  path text,
  aspeq_username text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_records (
  id bigint primary key,
  student_id text not null references public.students(id) on delete cascade,
  category text not null,
  subject text not null,
  exam_date date not null,
  attempt integer not null check (attempt >= 1),
  result text not null check (result in ('Pass', 'Fail')),
  score numeric check (score is null or (score >= 0 and score <= 100)),
  status text not null default 'Awaiting verification'
    check (status in ('Awaiting verification', 'Verified', 'Returned')),
  evidence text,
  note text,
  reviewer text,
  document_verified boolean not null default false,
  document_reviewer text,
  document_reviewed_at timestamptz,
  document_checks jsonb,
  student_note text,
  resubmitted_at timestamptz,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, category, subject, attempt)
);
create index if not exists exam_records_student_idx on public.exam_records(student_id);
create index if not exists exam_records_status_idx on public.exam_records(status);
create index if not exists exam_records_date_idx on public.exam_records(exam_date);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  message text not null,
  actor uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log(created_at);

create table if not exists public.notifications (
  id text primary key,
  student_id text not null references public.students(id) on delete cascade,
  result_id bigint,
  to_email text,
  subject text,
  message text,
  email_status text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_student_idx on public.notifications(student_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists students_set_updated_at on public.students;
create trigger students_set_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

drop trigger if exists exam_records_set_updated_at on public.exam_records;
create trigger exam_records_set_updated_at
  before update on public.exam_records
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Profile for every new auth user
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users that already exist.
insert into public.profiles (id, email, role)
select id, email, 'student'
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Role helpers (security definer so RLS does not recurse through profiles)
-- ---------------------------------------------------------------------------

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.current_student_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select student_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role in ('admin', 'staff') from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

revoke all on function public.current_app_role() from public;
revoke all on function public.current_student_id() from public;
revoke all on function public.is_staff() from public;
revoke all on function public.is_admin() from public;

grant execute on function public.current_app_role() to authenticated;
grant execute on function public.current_student_id() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.exam_records enable row level security;
alter table public.audit_log enable row level security;
alter table public.notifications enable row level security;

-- Profiles: everyone can read their own; staff can read all; admin can update.
drop policy if exists profiles_select_own_or_staff on public.profiles;
create policy profiles_select_own_or_staff
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_staff());

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Students: staff read; admin writes. Student read/write policies are
-- intentionally omitted until student access is approved.
drop policy if exists students_staff_select on public.students;
create policy students_staff_select
  on public.students for select
  to authenticated
  using (public.is_staff());

drop policy if exists students_admin_insert on public.students;
create policy students_admin_insert
  on public.students for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists students_admin_update on public.students;
create policy students_admin_update
  on public.students for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists students_admin_delete on public.students;
create policy students_admin_delete
  on public.students for delete
  to authenticated
  using (public.is_admin());

-- Exam records: staff/admin can submit and verify. No student policy yet.
drop policy if exists exam_records_staff_all on public.exam_records;
create policy exam_records_staff_all
  on public.exam_records for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- Audit: staff can read and append; no update/delete policies.
drop policy if exists audit_staff_select on public.audit_log;
create policy audit_staff_select
  on public.audit_log for select
  to authenticated
  using (public.is_staff());

drop policy if exists audit_staff_insert on public.audit_log;
create policy audit_staff_insert
  on public.audit_log for insert
  to authenticated
  with check (public.is_staff());

-- Notifications: staff/admin all. Student read/update policies are omitted
-- until student access is approved.
drop policy if exists notifications_staff_all on public.notifications;
create policy notifications_staff_all
  on public.notifications for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Grants (RLS still applies)
-- ---------------------------------------------------------------------------

grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.exam_records to authenticated;
grant select, insert on public.audit_log to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select, update on public.profiles to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Result Slip Storage bucket
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'result-slips',
  'result-slips',
  false,
  10485760,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists result_slips_staff_select on storage.objects;
create policy result_slips_staff_select
  on storage.objects for select
  to authenticated
  using (bucket_id = 'result-slips' and public.is_staff());

drop policy if exists result_slips_staff_insert on storage.objects;
create policy result_slips_staff_insert
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'result-slips' and public.is_staff());

drop policy if exists result_slips_staff_update on storage.objects;
create policy result_slips_staff_update
  on storage.objects for update
  to authenticated
  using (bucket_id = 'result-slips' and public.is_staff())
  with check (bucket_id = 'result-slips' and public.is_staff());

drop policy if exists result_slips_staff_delete on storage.objects;
create policy result_slips_staff_delete
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'result-slips' and public.is_staff());

-- ---------------------------------------------------------------------------
-- First admin
--
-- 1. Authentication → Users → Add user (email + password).
-- 2. Copy the new user's email and run:
--
--    insert into public.profiles (id, email, role, display_name)
--    select id, email, 'admin', 'TIF Admin'
--    from auth.users
--    where email = 'your-admin@example.com'
--    on conflict (id) do update
--      set role = 'admin', display_name = 'TIF Admin';
--
-- Add staff the same way with role = 'staff'.
-- If you disabled the auth trigger, use the same upsert for every new user.
-- Optional hardening: after creating staff accounts, disable new signups in
-- Authentication settings so only admin-created users can log in.
-- Student logins are not enabled in this phase.
-- ---------------------------------------------------------------------------
