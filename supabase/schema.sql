-- Citizen Loop schema + RLS

create extension if not exists "pgcrypto";

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('user', 'admin')) default 'user',
  name text,
  created_at timestamptz not null default now()
);

update public.profiles set role = 'user' where role = 'citizen';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'admin'));
alter table public.profiles alter column role set default 'user';

-- Issues
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  title text,
  description text not null,
  category text not null check (category in ('Waste','Water','Road','Hazard','Streetlight','Other')),
  priority text not null check (priority in ('Low','Medium','High')),
  status text not null check (status in ('Submitted','Reviewed','Assigned','In Progress','Resolved','Closed')) default 'Submitted',
  department text check (department in ('Sanitation','Water','Roads','Electrical','Hazards')),
  lat double precision not null,
  lng double precision not null,
  address_text text,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sla_deadline timestamptz,
  resolved_at timestamptz,
  sdg_goal int,
  sdg_target text
);

alter table public.issues add column if not exists resolution_note text;
alter table public.issues add column if not exists resolution_proof_url text;
alter table public.issues add column if not exists resolution_proof_note text;

update public.issues
set department = 'Hazards'
where department = 'Disaster/Hazards';
alter table public.issues drop constraint if exists issues_department_check;
alter table public.issues
  add constraint issues_department_check
    check (department in ('Sanitation','Water','Roads','Electrical','Hazards'));

-- Issue timeline
create table if not exists public.issue_timeline (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  status text not null check (status in ('Submitted','Reviewed','Assigned','In Progress','Resolved','Closed')),
  comment text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.issue_internal_notes (
  issue_id uuid primary key references public.issues(id) on delete cascade,
  note text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists issues_reporter_idx on public.issues (reporter_id);
create index if not exists issues_status_idx on public.issues (status);
create index if not exists timeline_issue_idx on public.issue_timeline (issue_id);
create index if not exists issues_sdg_idx on public.issues (sdg_goal);

-- Updated at trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_issues_updated_at on public.issues;
create trigger set_issues_updated_at
before update on public.issues
for each row execute function public.set_updated_at();

drop trigger if exists set_issue_internal_notes_updated_at on public.issue_internal_notes;
create trigger set_issue_internal_notes_updated_at
before update on public.issue_internal_notes
for each row execute function public.set_updated_at();

-- Handle new user profile
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role, name)
  values (new.id, 'user', coalesce(new.raw_user_meta_data->>'name', null));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Admin role helper to avoid recursive policy checks on profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Backfill profiles for users created before trigger existed
insert into public.profiles (id, role, name)
select
  u.id,
  'user',
  coalesce(u.raw_user_meta_data->>'name', null)
from auth.users u
on conflict (id) do nothing;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.issues enable row level security;
alter table public.issue_timeline enable row level security;
alter table public.issue_internal_notes enable row level security;

-- Profiles policies
drop policy if exists "Profiles are viewable by owner or admin" on public.profiles;
create policy "Profiles are viewable by owner or admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Profiles update by owner" on public.profiles;
create policy "Profiles update by owner"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = 'user');

drop policy if exists "Admins update any profile" on public.profiles;
create policy "Admins update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Profiles insert by owner" on public.profiles;
create policy "Profiles insert by owner"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid() and role = 'user');

-- Issues policies
drop policy if exists "Users insert own issues" on public.issues;
drop policy if exists "Citizens insert issues" on public.issues;
create policy "Users insert own issues"
  on public.issues for insert
  to authenticated
  with check (reporter_id = auth.uid());

drop policy if exists "Users read own issues or admin read all" on public.issues;
drop policy if exists "Citizens read own issues" on public.issues;
create policy "Users read own issues or admin read all"
  on public.issues for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "Admins update issues" on public.issues;
create policy "Admins update issues"
  on public.issues for update
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins delete issues" on public.issues;
create policy "Admins delete issues"
  on public.issues for delete
  to authenticated
  using (public.is_admin());

-- Public read policy (limited by column grants)
drop policy if exists "Public read issues" on public.issues;
create policy "Public read issues"
  on public.issues for select
  to anon
  using (true);

-- Issue timeline policies
drop policy if exists "Admins read all timeline" on public.issue_timeline;
create policy "Admins read all timeline"
  on public.issue_timeline for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Users read own issue timeline" on public.issue_timeline;
create policy "Users read own issue timeline"
  on public.issue_timeline for select
  to authenticated
  using (
    exists (
      select 1 from public.issues i
      where i.id = issue_timeline.issue_id
      and i.reporter_id = auth.uid()
    )
  );

drop policy if exists "Timeline read for owners or admins" on public.issue_timeline;

drop policy if exists "Admins insert timeline updates" on public.issue_timeline;
drop policy if exists "Timeline insert by owner or admin" on public.issue_timeline;
create policy "Admins insert timeline updates"
  on public.issue_timeline for insert
  to authenticated
  with check (public.is_admin());

-- Automatically create initial timeline row when issue is created.
create or replace function public.handle_issue_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.issue_timeline (issue_id, status, comment, created_by)
  values (new.id, new.status, 'Issue submitted by user.', new.reporter_id);
  return new;
end;
$$;

drop trigger if exists on_issue_created on public.issues;
create trigger on_issue_created
after insert on public.issues
for each row execute procedure public.handle_issue_created();

-- Internal notes policies (admin-only)
drop policy if exists "Admins read internal notes" on public.issue_internal_notes;
create policy "Admins read internal notes"
  on public.issue_internal_notes for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins insert internal notes" on public.issue_internal_notes;
create policy "Admins insert internal notes"
  on public.issue_internal_notes for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update internal notes" on public.issue_internal_notes;
create policy "Admins update internal notes"
  on public.issue_internal_notes for update
  to authenticated
  using (public.is_admin());

-- Permissions
revoke all on public.issues from anon, authenticated;
revoke all on public.issue_timeline from anon, authenticated;
revoke all on public.profiles from anon, authenticated;
revoke all on public.issue_internal_notes from anon, authenticated;

-- Anon can only read limited issue columns
grant select (id, title, description, category, priority, status, department, lat, lng, address_text, image_url, created_at, updated_at, sla_deadline, resolved_at, sdg_goal, sdg_target)
  on public.issues to anon;

-- Authenticated users need full access (RLS still applies)
grant select, insert, update, delete on public.issues to authenticated;
grant select, insert on public.issue_timeline to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.issue_internal_notes to authenticated;

create or replace view public.public_issues_safe as
select
  id,
  category,
  status,
  priority,
  lat,
  lng,
  created_at,
  sla_deadline,
  resolved_at,
  sdg_goal,
  sdg_target
from public.issues;

grant select on public.public_issues_safe to anon, authenticated;

-- Storage bucket for images
insert into storage.buckets (id, name, public)
values ('issue-images', 'issue-images', true)
on conflict do nothing;

insert into storage.buckets (id, name, public)
values ('resolution-proofs', 'resolution-proofs', true)
on conflict do nothing;

-- Storage policies
drop policy if exists "Public read issue images" on storage.objects;
create policy "Public read issue images"
  on storage.objects for select
  using (bucket_id = 'issue-images');

drop policy if exists "Authenticated upload issue images" on storage.objects;
create policy "Authenticated upload issue images"
  on storage.objects for insert
  with check (
    bucket_id = 'issue-images'
    and auth.role() = 'authenticated'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "Admin read resolution proofs" on storage.objects;
create policy "Admin read resolution proofs"
  on storage.objects for select
  using (bucket_id = 'resolution-proofs' and public.is_admin());

drop policy if exists "Admin upload resolution proofs" on storage.objects;
create policy "Admin upload resolution proofs"
  on storage.objects for insert
  with check (bucket_id = 'resolution-proofs' and public.is_admin());
