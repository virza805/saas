-- HRM Identity Schema (Phase 1)
-- Run on a NEW Supabase project dedicated to HRM.

-- ========== Helpers ==========
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'super_admin'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_admin_status()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select s.status
  from public.admin_status s
  where s.admin_id = auth.uid()
  order by s.created_at desc
  limit 1;
$$;

-- ========== Profiles ==========
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_id serial unique,
  role text not null default 'admin'
    check (role in ('super_admin', 'admin', 'employee')),
  full_name text,
  avatar_url text,
  phone text,
  address text,
  age integer check (age is null or (age >= 1 and age <= 150)),
  gender text check (
    gender is null
    or gender in ('male', 'female', 'other', 'prefer_not_to_say')
  ),
  twitter_url text,
  linkedin_url text,
  instagram_url text,
  facebook_url text,
  website_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========== Institutions ==========
create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null unique references auth.users (id) on delete cascade,
  institute_name text,
  institute_type text,
  logo_url text,
  total_employees int not null default 0,
  employee_limit int not null default 0,
  contact_phone text,
  contact_email text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========== Employee limit history ==========
create table if not exists public.employee_limit_history (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  admin_id uuid not null references auth.users (id) on delete cascade,
  previous_limit int not null,
  new_limit int not null,
  changed_by uuid not null references auth.users (id),
  note text,
  created_at timestamptz not null default now()
);

-- ========== Admin status ==========
create table if not exists public.admin_status (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'Passed'
    check (status in ('Registered', 'Active', 'Passed', 'Cancelled')),
  changed_by uuid references auth.users (id),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_status_history (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users (id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references auth.users (id),
  note text,
  created_at timestamptz not null default now()
);

-- ========== Google credentials (Phase 2 — schema only) ==========
create table if not exists public.google_credentials (
  admin_id uuid primary key references auth.users (id) on delete cascade,
  google_email text,
  api_key_encrypted text,
  oauth_refresh_token_encrypted text,
  oauth_access_token_encrypted text,
  access_token_expires_at timestamptz,
  scopes text[],
  drive_root_folder_id text,
  workbook_id text,
  docs_templates jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========== Employees ==========
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  admin_id uuid not null references auth.users (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  employee_code text,
  full_name text not null,
  email text not null,
  phone text,
  designation text,
  department text,
  join_date date,
  status text not null default 'Registered'
    check (status in ('Registered', 'Active', 'Passed', 'Cancelled')),
  sheet_row_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, email)
);

-- ========== Audit log ==========
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ========== Indexes ==========
create index if not exists idx_institutions_admin_id on public.institutions (admin_id);
create index if not exists idx_employees_admin_id on public.employees (admin_id);
create index if not exists idx_employees_institution_id on public.employees (institution_id);
create index if not exists idx_employees_user_id on public.employees (user_id);
create index if not exists idx_admin_status_admin_id on public.admin_status (admin_id, created_at desc);

-- ========== New user handler ==========
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  intended text;
  user_role text;
  inst_name text;
begin
  intended := coalesce(new.raw_user_meta_data->>'intended_role', '');

  if intended = 'employee' then
    user_role := 'employee';
  elsif intended = 'super_admin' then
    user_role := 'super_admin';
  else
    user_role := 'admin';
  end if;

  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name'
    ),
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture'
    ),
    user_role
  );

  if user_role = 'admin' then
    inst_name := coalesce(
      new.raw_user_meta_data->>'full_name',
      split_part(new.email, '@', 1),
      'My Institution'
    );

    insert into public.institutions (admin_id, institute_name, contact_email)
    values (new.id, inst_name, new.email);

    insert into public.admin_status (admin_id, status)
    values (new.id, 'Passed');
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== Admin status history trigger ==========
create or replace function public.log_admin_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_status_history (admin_id, previous_status, new_status, changed_by, note)
  values (new.admin_id, null, new.status, new.changed_by, new.note);
  return new;
end;
$$;

drop trigger if exists on_admin_status_insert on public.admin_status;
create trigger on_admin_status_insert
  after insert on public.admin_status
  for each row execute function public.log_admin_status_change();

-- ========== Employee limit enforcement ==========
create or replace function public.enforce_employee_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  lim int;
  cnt int;
begin
  select i.employee_limit into lim
  from public.institutions i
  where i.id = new.institution_id;

  select count(*)::int into cnt
  from public.employees e
  where e.institution_id = new.institution_id
    and e.status in ('Registered', 'Active');

  if lim <= 0 or cnt >= lim then
    raise exception 'Employee limit reached (% of % slots used). Contact Super Admin to increase limit.', cnt, lim;
  end if;

  return new;
end;
$$;

drop trigger if exists check_employee_limit on public.employees;
create trigger check_employee_limit
  before insert on public.employees
  for each row
  when (new.status in ('Registered', 'Active'))
  execute function public.enforce_employee_limit();

-- ========== Update institution employee count ==========
create or replace function public.sync_institution_employee_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.institutions
  set total_employees = (
    select count(*) from public.employees e
    where e.institution_id = coalesce(new.institution_id, old.institution_id)
      and e.status in ('Registered', 'Active', 'Passed')
  ),
  updated_at = now()
  where id = coalesce(new.institution_id, old.institution_id);
  return coalesce(new, old);
end;
$$;

drop trigger if exists sync_employee_count on public.employees;
create trigger sync_employee_count
  after insert or update or delete on public.employees
  for each row execute function public.sync_institution_employee_count();

-- ========== Super Admin: set employee limit ==========
create or replace function public.set_employee_limit(
  p_institution_id uuid,
  p_new_limit int,
  p_note text default null
)
returns public.institutions
language plpgsql
security definer
set search_path = public
as $$
declare
  inst public.institutions;
  prev int;
begin
  if not public.is_super_admin() then
    raise exception 'Only Super Admin can change employee limits';
  end if;

  select * into inst from public.institutions where id = p_institution_id;
  if not found then
    raise exception 'Institution not found';
  end if;

  prev := inst.employee_limit;

  update public.institutions
  set employee_limit = p_new_limit, updated_at = now()
  where id = p_institution_id
  returning * into inst;

  insert into public.employee_limit_history (
    institution_id, admin_id, previous_limit, new_limit, changed_by, note
  ) values (
    inst.id, inst.admin_id, prev, p_new_limit, auth.uid(), p_note
  );

  insert into public.audit_log (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(), 'employee_limit_changed', 'institution', inst.id,
    jsonb_build_object('previous', prev, 'new', p_new_limit)
  );

  return inst;
end;
$$;

-- ========== Super Admin: set admin status ==========
create or replace function public.set_admin_status(
  p_admin_id uuid,
  p_status text,
  p_note text default null
)
returns public.admin_status
language plpgsql
security definer
set search_path = public
as $$
declare
  prev text;
  row public.admin_status;
begin
  if not public.is_super_admin() then
    raise exception 'Only Super Admin can change admin status';
  end if;

  if p_status not in ('Registered', 'Active', 'Passed', 'Cancelled') then
    raise exception 'Invalid status';
  end if;

  select s.status into prev
  from public.admin_status s
  where s.admin_id = p_admin_id
  order by s.created_at desc
  limit 1;

  insert into public.admin_status (admin_id, status, changed_by, note)
  values (p_admin_id, p_status, auth.uid(), p_note)
  returning * into row;

  if prev is not null and prev <> p_status then
    insert into public.admin_status_history (admin_id, previous_status, new_status, changed_by, note)
    values (p_admin_id, prev, p_status, auth.uid(), p_note);
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(), 'admin_status_changed', 'admin', p_admin_id,
    jsonb_build_object('previous', prev, 'new', p_status)
  );

  return row;
end;
$$;

-- ========== RLS ==========
alter table public.profiles enable row level security;
alter table public.institutions enable row level security;
alter table public.employee_limit_history enable row level security;
alter table public.admin_status enable row level security;
alter table public.admin_status_history enable row level security;
alter table public.google_credentials enable row level security;
alter table public.employees enable row level security;
alter table public.audit_log enable row level security;

-- Profiles
create policy profiles_select on public.profiles for select using (
  id = auth.uid()
  or public.is_super_admin()
  or (public.is_admin() and role = 'employee' and id in (
    select e.user_id from public.employees e where e.admin_id = auth.uid() and e.user_id is not null
  ))
);

create policy profiles_update_own on public.profiles for update using (
  id = auth.uid()
) with check (
  id = auth.uid()
);

create policy profiles_super_admin_update on public.profiles for update using (
  public.is_super_admin()
);

-- Institutions
create policy institutions_select on public.institutions for select using (
  admin_id = auth.uid() or public.is_super_admin()
);

create policy institutions_super_admin_all on public.institutions for all using (
  public.is_super_admin()
) with check (public.is_super_admin());

create policy institutions_admin_update on public.institutions for update using (
  admin_id = auth.uid()
) with check (admin_id = auth.uid());

-- Employee limit history
create policy limit_history_select on public.employee_limit_history for select using (
  public.is_super_admin() or admin_id = auth.uid()
);

create policy limit_history_insert on public.employee_limit_history for insert with check (
  public.is_super_admin()
);

-- Admin status
create policy admin_status_select on public.admin_status for select using (
  admin_id = auth.uid() or public.is_super_admin()
);

create policy admin_status_insert on public.admin_status for insert with check (
  public.is_super_admin() or admin_id = auth.uid()
);

-- Admin status history
create policy admin_status_history_select on public.admin_status_history for select using (
  admin_id = auth.uid() or public.is_super_admin()
);

-- Google credentials (super admin + own admin read metadata only via app; secrets via Edge Functions)
create policy google_credentials_super on public.google_credentials for all using (
  public.is_super_admin()
) with check (public.is_super_admin());

create policy google_credentials_admin_select on public.google_credentials for select using (
  admin_id = auth.uid()
);

-- Employees
create policy employees_select on public.employees for select using (
  public.is_super_admin()
  or admin_id = auth.uid()
  or user_id = auth.uid()
);

create policy employees_admin_insert on public.employees for insert with check (
  admin_id = auth.uid() and public.is_admin()
);

create policy employees_admin_update on public.employees for update using (
  admin_id = auth.uid() and public.is_admin()
) with check (admin_id = auth.uid());

create policy employees_admin_delete on public.employees for delete using (
  admin_id = auth.uid() and public.is_admin()
);

create policy employees_super_admin on public.employees for all using (
  public.is_super_admin()
) with check (public.is_super_admin());

-- Audit log
create policy audit_log_select on public.audit_log for select using (
  public.is_super_admin()
);

create policy audit_log_insert on public.audit_log for insert with check (
  actor_id = auth.uid()
);

-- ========== Seed Super Admin (manual step) ==========
-- After creating your super admin auth user in Supabase Dashboard:
-- UPDATE public.profiles SET role = 'super_admin' WHERE id = '<super-admin-uuid>';
