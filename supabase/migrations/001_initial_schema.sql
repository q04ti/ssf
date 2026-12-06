-- SSF Unit Hub: Initial Multi-Tenant Schema, Views, Functions & RLS Policies
-- Run this file in Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  avatar_url text,
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  district text not null,
  division text not null default '',
  logo_url text,
  theme_colour text not null default '#059669',
  whatsapp_number text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  rejection_reason text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.unit_members (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  joined_at timestamptz not null default now(),
  unique (unit_id, user_id)
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'General',
  date date not null,
  start_time time not null,
  end_time time not null,
  venue text not null,
  max_seats integer check (max_seats is null or max_seats > 0),
  image_url text,
  photos text[] not null default '{}',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.program_rsvps (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'going' check (status in ('going', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (program_id, user_id)
);

create table if not exists public.circulars (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'Notice',
  attachment_url text,
  published_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id) on delete restrict
);

create table if not exists public.unit_updates (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  title text not null,
  body text not null default '',
  update_type text not null default 'update' check (update_type in ('update', 'photo', 'result', 'shoutout')),
  image_url text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.attendances (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  marked_by uuid not null references public.profiles(id) on delete restrict,
  marked_at timestamptz not null default now(),
  unique (program_id, user_id)
);

create table if not exists public.points_log (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  points integer not null,
  reason text not null,
  source_type text not null check (source_type in ('attendance', 'volunteer', 'win', 'lead', 'manual')),
  program_id uuid references public.programs(id) on delete set null,
  awarded_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  badge_name text not null,
  awarded_at timestamptz not null default now(),
  unique (user_id, unit_id, badge_name)
);

create table if not exists public.checkin_codes (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.checkin_submissions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  code_entered text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  submitted_at timestamptz not null default now(),
  confirmed_by uuid references public.profiles(id) on delete set null,
  confirmed_at timestamptz,
  unique (program_id, user_id)
);

-- Indexes for performance
create index if not exists idx_units_status_district on public.units (status, district);
create unique index if not exists idx_units_one_active_creator
  on public.units (created_by)
  where status in ('pending', 'approved', 'suspended');
create index if not exists idx_unit_members_unit_status on public.unit_members (unit_id, status);
create index if not exists idx_unit_members_user on public.unit_members (user_id);
create unique index if not exists idx_unit_members_one_active_per_user
  on public.unit_members (user_id)
  where status in ('pending', 'approved');
create index if not exists idx_programs_unit_date on public.programs (unit_id, date desc);
create index if not exists idx_program_rsvps_program_status on public.program_rsvps (program_id, status);
create index if not exists idx_circulars_unit_published on public.circulars (unit_id, published_at desc);
create index if not exists idx_unit_updates_unit_created on public.unit_updates (unit_id, created_at desc);
create index if not exists idx_attendances_program on public.attendances (program_id);
create index if not exists idx_points_log_unit_user_created on public.points_log (unit_id, user_id, created_at desc);
create index if not exists idx_badges_unit_user on public.badges (unit_id, user_id);
create index if not exists idx_checkin_codes_program on public.checkin_codes (program_id, expires_at desc);

-- ============================================================================
-- 2. HELPER FUNCTIONS FOR RLS & LEVELS
-- ============================================================================

create or replace function public.calculate_member_level(total_pts integer)
returns text
language sql
immutable
as $$
  select case
    when total_pts >= 300 then 'Gold'
    when total_pts >= 150 then 'Silver'
    when total_pts >= 50 then 'Bronze'
    else 'New Member'
  end;
$$;

create or replace function public.is_platform_admin(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = check_user and is_platform_admin = true
  );
$$;

create or replace function public.is_unit_admin(check_unit uuid, check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.unit_members
    where unit_id = check_unit
      and user_id = check_user
      and role = 'admin'
      and status = 'approved'
  );
$$;

create or replace function public.is_unit_member(check_unit uuid, check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.unit_members
    where unit_id = check_unit
      and user_id = check_user
      and status = 'approved'
  );
$$;

create or replace function public.user_has_unit(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.unit_members
    where user_id = check_user
      and status in ('pending', 'approved')
  )
  or exists (
    select 1 from public.units
    where created_by = check_user
      and status in ('pending', 'approved', 'suspended')
  );
$$;

create or replace function public.get_unit_status(target_unit_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select status from public.units where id = target_unit_id;
$$;

create or replace function public.user_has_other_unit(
  exclude_unit_id uuid,
  check_user uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.unit_members
    where user_id = check_user
      and (exclude_unit_id is null or unit_id <> exclude_unit_id)
      and status in ('pending', 'approved')
  )
  or exists (
    select 1 from public.units
    where created_by = check_user
      and (exclude_unit_id is null or id <> exclude_unit_id)
      and status in ('pending', 'approved', 'suspended')
  );
$$;

-- ============================================================================
-- 3. AUTOMATIC TRIGGERS (Profile creation, Unit approval -> Admin, Points & Badges)
-- ============================================================================

-- Create profile row automatically on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data->>'phone'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- When a unit is approved, ensure its creator becomes an approved Unit Admin
create or replace function public.handle_unit_approved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    insert into public.unit_members (unit_id, user_id, role, status)
    values (new.id, new.created_by, 'admin', 'approved')
    on conflict (unit_id, user_id)
    do update set role = 'admin', status = 'approved';
  end if;
  return new;
end;
$$;

drop trigger if exists on_unit_approved on public.units;
create trigger on_unit_approved
  after insert or update of status on public.units
  for each row execute function public.handle_unit_approved();

-- When attendance is marked, award +10 pts (+5 bonus if RSVP'd 'going') & attendance badges
create or replace function public.handle_attendance_award()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_unit_id uuid;
  v_program_title text;
  v_has_rsvp boolean;
  v_attendance_count integer;
begin
  select unit_id, title into v_unit_id, v_program_title
  from public.programs
  where id = new.program_id;

  if v_unit_id is null then
    raise exception 'Program not found';
  end if;

  if not public.is_unit_member(v_unit_id, new.user_id) then
    raise exception 'Only approved members of this unit can receive attendance or points';
  end if;

  select exists (
    select 1 from public.program_rsvps
    where program_id = new.program_id
      and user_id = new.user_id
      and status = 'going'
  ) into v_has_rsvp;

  insert into public.points_log (unit_id, user_id, points, reason, source_type, program_id, awarded_by)
  values (
    v_unit_id,
    new.user_id,
    10,
    'Attended program: ' || v_program_title,
    'attendance',
    new.program_id,
    new.marked_by
  );

  if v_has_rsvp then
    insert into public.points_log (unit_id, user_id, points, reason, source_type, program_id, awarded_by)
    values (
      v_unit_id,
      new.user_id,
      5,
      'RSVP + Attendance bonus: ' || v_program_title,
      'attendance',
      new.program_id,
      new.marked_by
    );
  end if;

  select count(*) into v_attendance_count
  from public.attendances a
  join public.programs p on p.id = a.program_id
  where p.unit_id = v_unit_id and a.user_id = new.user_id;

  if v_attendance_count >= 1 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, 'First Program')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  if v_attendance_count >= 5 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, '5 Programs')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  if v_attendance_count >= 10 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, '10 Programs')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  if v_attendance_count >= 25 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, '25 Programs')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_attendance_created on public.attendances;
create trigger on_attendance_created
  after insert on public.attendances
  for each row execute function public.handle_attendance_award();

-- Auto-award Volunteer Star and Organiser badges on points_log insert
create or replace function public.handle_points_badges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.source_type = 'volunteer' then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, new.unit_id, 'Volunteer Star')
    on conflict (user_id, unit_id, badge_name) do nothing;
  elsif new.source_type = 'lead' then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, new.unit_id, 'Organiser')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_points_log_created on public.points_log;
create trigger on_points_log_created
  after insert on public.points_log
  for each row execute function public.handle_points_badges();

-- ============================================================================
-- 4. VIEWS & RPC FUNCTIONS FOR LEADERBOARD, PUBLIC READS & ANTI-CHEAT ACTIONS
-- ============================================================================

create or replace view public.unit_member_stats as
select
  um.unit_id,
  um.user_id,
  coalesce(sum(pl.points), 0)::integer as total_points,
  public.calculate_member_level(coalesce(sum(pl.points), 0)::integer) as level,
  (
    select count(*)::integer
    from public.attendances a
    join public.programs p on p.id = a.program_id
    where p.unit_id = um.unit_id and a.user_id = um.user_id
  ) as programs_attended
from public.unit_members um
left join public.points_log pl
  on pl.unit_id = um.unit_id and pl.user_id = um.user_id
where um.status = 'approved'
group by um.unit_id, um.user_id;

-- Public leaderboard RPC (returns first name + initial or display name, NO phone/email)
create or replace function public.get_unit_leaderboard(
  target_unit_id uuid,
  time_scope text default 'all'
)
returns table (
  rank bigint,
  user_id uuid,
  display_name text,
  first_name text,
  points integer,
  total_points integer,
  level text,
  programs_attended integer,
  badges text[]
)
language sql
stable
security definer
set search_path = public
as $$
  with scoped_points as (
    select
      um.user_id,
      coalesce(sum(
        case
          when time_scope = 'month' then
            case
              when date_trunc('month', pl.created_at) = date_trunc('month', now()) then pl.points
              else 0
            end
          else pl.points
        end
      ), 0)::integer as period_points,
      coalesce(sum(pl.points), 0)::integer as all_points
    from public.unit_members um
    left join public.points_log pl
      on pl.unit_id = um.unit_id and pl.user_id = um.user_id
    where um.unit_id = target_unit_id
      and um.status = 'approved'
    group by um.user_id
  )
  select
    row_number() over (order by sp.period_points desc, sp.all_points desc, p.full_name asc) as rank,
    sp.user_id,
    p.full_name as display_name,
    split_part(p.full_name, ' ', 1) as first_name,
    sp.period_points as points,
    sp.all_points as total_points,
    public.calculate_member_level(sp.all_points) as level,
    (
      select count(*)::integer
      from public.attendances a
      join public.programs pr on pr.id = a.program_id
      where pr.unit_id = target_unit_id and a.user_id = sp.user_id
    ) as programs_attended,
    coalesce(
      (select array_agg(b.badge_name order by b.awarded_at asc)
       from public.badges b
       where b.unit_id = target_unit_id and b.user_id = sp.user_id),
      '{}'::text[]
    ) as badges
  from scoped_points sp
  join public.profiles p on p.id = sp.user_id
  order by rank asc;
$$;

-- Public unit members list RPC: ONLY first_name + level + badges (zero private data)
create or replace function public.get_unit_members_public(target_unit_id uuid)
returns table (
  user_id uuid,
  first_name text,
  level text,
  badges text[],
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    um.user_id,
    split_part(p.full_name, ' ', 1) as first_name,
    public.calculate_member_level(
      coalesce((select sum(pl.points)::integer from public.points_log pl where pl.unit_id = target_unit_id and pl.user_id = um.user_id), 0)
    ) as level,
    coalesce(
      (select array_agg(b.badge_name order by b.awarded_at asc)
       from public.badges b
       where b.unit_id = target_unit_id and b.user_id = um.user_id),
      '{}'::text[]
    ) as badges,
    um.joined_at
  from public.unit_members um
  join public.profiles p on p.id = um.user_id
  where um.unit_id = target_unit_id
    and um.status = 'approved'
  order by um.joined_at asc;
$$;

-- Public program attendees/RSVPs first names ONLY
create or replace function public.get_program_attendees_public(target_program_id uuid)
returns table (
  user_id uuid,
  first_name text,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.user_id,
    split_part(p.full_name, ' ', 1) as first_name,
    r.status
  from public.program_rsvps r
  join public.profiles p on p.id = r.user_id
  where r.program_id = target_program_id
    and r.status = 'going'
  order by r.created_at asc;
$$;

-- Unit Admin member roster (without exposing private phone unless needed; returns full_name, role, status)
create or replace function public.get_unit_members_admin(target_unit_id uuid)
returns table (
  id uuid,
  user_id uuid,
  full_name text,
  role text,
  status text,
  joined_at timestamptz,
  total_points integer,
  level text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_unit_admin(target_unit_id, auth.uid()) then
    raise exception 'Only unit admins can view the full unit roster';
  end if;

  return query
  select
    um.id,
    um.user_id,
    p.full_name,
    um.role,
    um.status,
    um.joined_at,
    coalesce((select sum(pl.points)::integer from public.points_log pl where pl.unit_id = target_unit_id and pl.user_id = um.user_id), 0) as total_points,
    public.calculate_member_level(
      coalesce((select sum(pl.points)::integer from public.points_log pl where pl.unit_id = target_unit_id and pl.user_id = um.user_id), 0)
    ) as level
  from public.unit_members um
  join public.profiles p on p.id = um.user_id
  where um.unit_id = target_unit_id
  order by um.status asc, um.joined_at desc;
end;
$$;

-- Public unit summaries for directory
create or replace function public.get_public_units_summary()
returns table (
  id uuid,
  name text,
  slug text,
  description text,
  district text,
  division text,
  logo_url text,
  theme_colour text,
  whatsapp_number text,
  status text,
  member_count integer,
  total_points integer,
  next_program_date date,
  activity_score integer,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    u.name,
    u.slug,
    u.description,
    u.district,
    u.division,
    u.logo_url,
    u.theme_colour,
    u.whatsapp_number,
    u.status,
    (select count(*)::integer from public.unit_members um where um.unit_id = u.id and um.status = 'approved') as member_count,
    coalesce((select sum(pl.points)::integer from public.points_log pl where pl.unit_id = u.id), 0) as total_points,
    (select min(pr.date) from public.programs pr where pr.unit_id = u.id and pr.date >= current_date) as next_program_date,
    coalesce((
      select sum(pl.points)::integer
      from public.points_log pl
      where pl.unit_id = u.id and date_trunc('month', pl.created_at) = date_trunc('month', now())
    ), 0) as activity_score,
    u.created_at
  from public.units u
  where u.status = 'approved'
  order by activity_score desc, member_count desc, u.created_at desc;
$$;

-- Safe RSVP RPC enforcing Gold Priority slots when max_seats is limited
create or replace function public.rsvp_to_program(target_program_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prog record;
  v_going_count integer;
  v_user_pts integer;
  v_is_gold boolean;
  v_priority_reserve integer := 0;
  v_existing text;
begin
  if v_uid is null then
    raise exception 'Authentication required to RSVP';
  end if;

  select * into v_prog from public.programs where id = target_program_id;
  if v_prog.id is null then
    raise exception 'Program not found';
  end if;

  if not public.is_unit_member(v_prog.unit_id, v_uid) then
    raise exception 'Only approved members of this unit can RSVP';
  end if;

  select status into v_existing
  from public.program_rsvps
  where program_id = target_program_id and user_id = v_uid;

  if v_existing = 'going' then
    update public.program_rsvps
    set status = 'cancelled'
    where program_id = target_program_id and user_id = v_uid;
    return jsonb_build_object('status', 'cancelled');
  end if;

  if v_prog.max_seats is not null then
    select count(*)::integer into v_going_count
    from public.program_rsvps
    where program_id = target_program_id and status = 'going';

    select coalesce(sum(points), 0)::integer into v_user_pts
    from public.points_log
    where unit_id = v_prog.unit_id and user_id = v_uid;

    v_is_gold := v_user_pts >= 300;
    if v_prog.max_seats >= 5 then
      v_priority_reserve := greatest(1, floor(v_prog.max_seats * 0.2)::integer);
    end if;

    if v_going_count >= v_prog.max_seats then
      raise exception 'Program is full';
    end if;

    if not v_is_gold and v_going_count >= (v_prog.max_seats - v_priority_reserve) then
      raise exception 'Remaining seats are reserved for Gold priority members';
    end if;
  end if;

  insert into public.program_rsvps (program_id, user_id, status)
  values (target_program_id, v_uid, 'going')
  on conflict (program_id, user_id)
  do update set status = 'going', created_at = now();

  return jsonb_build_object('status', 'going');
end;
$$;

-- Member submits venue check-in code (verified against active non-expired code; awaits admin confirmation)
create or replace function public.submit_checkin_code(target_program_id uuid, entered_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_valid boolean;
  v_unit_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select unit_id into v_unit_id from public.programs where id = target_program_id;
  if v_unit_id is null then
    raise exception 'Program not found';
  end if;

  if not public.is_unit_member(v_unit_id, v_uid) then
    raise exception 'Only approved members of this unit can check in';
  end if;

  select exists (
    select 1 from public.checkin_codes cc
    where cc.program_id = target_program_id
      and upper(trim(cc.code)) = upper(trim(entered_code))
      and cc.expires_at > now()
  ) into v_valid;

  if not v_valid then
    raise exception 'Invalid or expired check-in code';
  end if;

  insert into public.checkin_submissions (program_id, user_id, code_entered, status)
  values (target_program_id, v_uid, upper(trim(entered_code)), 'pending')
  on conflict (program_id, user_id)
  do update set code_entered = upper(trim(entered_code)), status = 'pending', submitted_at = now();

  return jsonb_build_object('status', 'pending', 'message', 'Check-in submitted! Awaiting Unit Admin confirmation.');
end;
$$;

-- Unit Admin confirms a member's check-in submission -> marks attendance & awards points
create or replace function public.confirm_checkin_submission(submission_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub record;
  v_unit_id uuid;
begin
  select cs.*, p.unit_id into v_sub
  from public.checkin_submissions cs
  join public.programs p on p.id = cs.program_id
  where cs.id = submission_id;

  if v_sub.id is null then
    raise exception 'Check-in submission not found';
  end if;

  v_unit_id := v_sub.unit_id;
  if not public.is_unit_admin(v_unit_id, auth.uid()) then
    raise exception 'Only Unit Admins can confirm attendance';
  end if;

  if not public.is_unit_member(v_unit_id, v_sub.user_id) then
    raise exception 'Only approved members of this unit can receive attendance';
  end if;

  update public.checkin_submissions
  set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
  where id = submission_id;

  insert into public.attendances (program_id, user_id, marked_by)
  values (v_sub.program_id, v_sub.user_id, auth.uid())
  on conflict (program_id, user_id) do nothing;
end;
$$;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.units enable row level security;
alter table public.unit_members enable row level security;
alter table public.programs enable row level security;
alter table public.program_rsvps enable row level security;
alter table public.circulars enable row level security;
alter table public.unit_updates enable row level security;
alter table public.attendances enable row level security;
alter table public.points_log enable row level security;
alter table public.badges enable row level security;
alter table public.checkin_codes enable row level security;
alter table public.checkin_submissions enable row level security;

-- PROFILES
create policy "profiles_select_own_or_platform_admin" on public.profiles
  for select using (auth.uid() = id or public.is_platform_admin());

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id and is_platform_admin = false);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and is_platform_admin = (select p.is_platform_admin from public.profiles p where p.id = auth.uid())
  );

-- UNITS
create policy "units_select_public_or_authorized" on public.units
  for select using (
    status = 'approved'
    or created_by = auth.uid()
    or public.is_unit_admin(id)
    or public.is_platform_admin()
  );

create policy "units_insert_authenticated" on public.units
  for insert with check (
    auth.uid() = created_by
    and status in ('approved', 'pending')
    and not public.user_has_unit(auth.uid())
  );

create policy "units_update_unit_admin_or_platform_admin" on public.units
  for update using (
    public.is_unit_admin(id)
    or public.is_platform_admin()
    or (created_by = auth.uid() and status = 'rejected')
  )
  with check (
    public.is_platform_admin()
    or (
      public.is_unit_admin(id)
      and status = public.get_unit_status(units.id)
    )
    or (
      created_by = auth.uid()
      and status = 'pending'
      and not public.user_has_other_unit(units.id, auth.uid())
    )
  );

-- UNIT MEMBERS
create policy "unit_members_select_own_or_admins" on public.unit_members
  for select using (
    user_id = auth.uid()
    or public.is_unit_admin(unit_id)
    or public.is_platform_admin()
  );

create policy "unit_members_insert_self_request" on public.unit_members
  for insert with check (
    auth.uid() = user_id
    and role = 'member'
    and status = 'pending'
    and not public.user_has_unit(auth.uid())
  );

create policy "unit_members_update_unit_admin_only" on public.unit_members
  for update using (public.is_unit_admin(unit_id))
  with check (public.is_unit_admin(unit_id));

create policy "unit_members_delete_self_or_unit_admin" on public.unit_members
  for delete using (user_id = auth.uid() or public.is_unit_admin(unit_id));

-- PROGRAMS
create policy "programs_select_public" on public.programs
  for select using (
    exists (
      select 1 from public.units u
      where u.id = programs.unit_id
        and (u.status = 'approved' or public.is_unit_admin(u.id))
    )
  );

create policy "programs_insert_unit_admin" on public.programs
  for insert with check (public.is_unit_admin(unit_id) and created_by = auth.uid());

create policy "programs_update_unit_admin" on public.programs
  for update using (public.is_unit_admin(unit_id))
  with check (public.is_unit_admin(unit_id));

create policy "programs_delete_unit_admin" on public.programs
  for delete using (public.is_unit_admin(unit_id));

-- PROGRAM RSVPS
create policy "rsvps_select_own_or_unit_admin" on public.program_rsvps
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.programs p
      where p.id = program_rsvps.program_id and public.is_unit_admin(p.unit_id)
    )
  );

create policy "rsvps_insert_own" on public.program_rsvps
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.programs p
      where p.id = program_rsvps.program_id
        and public.is_unit_member(p.unit_id, auth.uid())
    )
  );

create policy "rsvps_update_own" on public.program_rsvps
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.programs p
      where p.id = program_rsvps.program_id
        and public.is_unit_member(p.unit_id, auth.uid())
    )
  );

-- CIRCULARS
create policy "circulars_select_public" on public.circulars
  for select using (
    exists (
      select 1 from public.units u
      where u.id = circulars.unit_id
        and (u.status = 'approved' or public.is_unit_admin(u.id))
    )
  );

create policy "circulars_insert_unit_admin" on public.circulars
  for insert with check (public.is_unit_admin(unit_id) and created_by = auth.uid());

create policy "circulars_update_unit_admin" on public.circulars
  for update using (public.is_unit_admin(unit_id))
  with check (public.is_unit_admin(unit_id));

create policy "circulars_delete_unit_admin" on public.circulars
  for delete using (public.is_unit_admin(unit_id));

-- UNIT UPDATES
create policy "unit_updates_select_public" on public.unit_updates
  for select using (
    exists (
      select 1 from public.units u
      where u.id = unit_updates.unit_id
        and (u.status = 'approved' or public.is_unit_admin(u.id))
    )
  );

create policy "unit_updates_insert_unit_admin" on public.unit_updates
  for insert with check (public.is_unit_admin(unit_id) and created_by = auth.uid());

create policy "unit_updates_delete_unit_admin" on public.unit_updates
  for delete using (public.is_unit_admin(unit_id));

-- ATTENDANCES (Admin-only write!)
create policy "attendances_select_own_or_unit_admin" on public.attendances
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.programs p
      where p.id = attendances.program_id and public.is_unit_admin(p.unit_id)
    )
  );

create policy "attendances_insert_unit_admin_only" on public.attendances
  for insert with check (
    marked_by = auth.uid()
    and exists (
      select 1 from public.programs p
      where p.id = attendances.program_id
        and public.is_unit_admin(p.unit_id)
        and public.is_unit_member(p.unit_id, attendances.user_id)
    )
  );

create policy "attendances_delete_unit_admin_only" on public.attendances
  for delete using (
    exists (
      select 1 from public.programs p
      where p.id = attendances.program_id and public.is_unit_admin(p.unit_id)
    )
  );

-- POINTS LOG (Member can only read own points; ONLY Unit Admin can insert!)
create policy "points_log_select_own_or_unit_admin" on public.points_log
  for select using (user_id = auth.uid() or public.is_unit_admin(unit_id));

create policy "points_log_insert_unit_admin_only" on public.points_log
  for insert with check (
    awarded_by = auth.uid()
    and public.is_unit_admin(unit_id)
    and public.is_unit_member(unit_id, points_log.user_id)
  );

-- BADGES
create policy "badges_select_own_or_unit_admin" on public.badges
  for select using (user_id = auth.uid() or public.is_unit_admin(unit_id));

create policy "badges_insert_unit_admin" on public.badges
  for insert with check (public.is_unit_admin(unit_id));

-- CHECKIN CODES (Unit Admin only!)
create policy "checkin_codes_select_unit_admin" on public.checkin_codes
  for select using (
    exists (
      select 1 from public.programs p
      where p.id = checkin_codes.program_id and public.is_unit_admin(p.unit_id)
    )
  );

create policy "checkin_codes_insert_unit_admin" on public.checkin_codes
  for insert with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.programs p
      where p.id = checkin_codes.program_id and public.is_unit_admin(p.unit_id)
    )
  );

create policy "checkin_codes_delete_unit_admin" on public.checkin_codes
  for delete using (
    exists (
      select 1 from public.programs p
      where p.id = checkin_codes.program_id and public.is_unit_admin(p.unit_id)
    )
  );

-- CHECKIN SUBMISSIONS
create policy "checkin_submissions_select_own_or_unit_admin" on public.checkin_submissions
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.programs p
      where p.id = checkin_submissions.program_id and public.is_unit_admin(p.unit_id)
    )
  );

create policy "checkin_submissions_update_unit_admin" on public.checkin_submissions
  for update using (
    exists (
      select 1 from public.programs p
      where p.id = checkin_submissions.program_id and public.is_unit_admin(p.unit_id)
    )
  );

-- ============================================================================
-- 6. STORAGE BUCKETS & POLICIES (Logos, Program Photos, Circular Attachments)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('unit-assets', 'unit-assets', true)
on conflict (id) do nothing;

create policy "unit_assets_public_read" on storage.objects
  for select using (bucket_id = 'unit-assets');

create policy "unit_assets_authenticated_upload" on storage.objects
  for insert with check (bucket_id = 'unit-assets' and auth.role() = 'authenticated');

create policy "unit_assets_authenticated_update" on storage.objects
  for update using (bucket_id = 'unit-assets' and auth.uid() = owner);

-- ============================================================================
-- 7. MEMBERSHIP LIFECYCLE RPCs (Leave Unit & Remove Member)
-- ============================================================================

create or replace function public.leave_unit(target_unit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_mem record;
  v_other_admins integer := 0;
  v_other_members integer := 0;
  v_next_owner uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_mem
  from public.unit_members
  where unit_id = target_unit_id and user_id = v_uid;

  if v_mem.id is null then
    raise exception 'Membership not found';
  end if;

  if v_mem.status in ('pending', 'rejected') then
    delete from public.unit_members where id = v_mem.id;
    return;
  end if;

  if v_mem.role = 'admin' then
    select count(*)::integer into v_other_admins
    from public.unit_members
    where unit_id = target_unit_id
      and role = 'admin'
      and status = 'approved'
      and user_id <> v_uid;

    select count(*)::integer into v_other_members
    from public.unit_members
    where unit_id = target_unit_id
      and status = 'approved'
      and user_id <> v_uid;

    if v_other_admins = 0 and v_other_members > 0 then
      raise exception 'Promote another member to Unit Admin before leaving this unit.';
    end if;

    if v_other_admins > 0 then
      select user_id into v_next_owner
      from public.unit_members
      where unit_id = target_unit_id
        and role = 'admin'
        and status = 'approved'
        and user_id <> v_uid
      limit 1;

      update public.units
      set created_by = v_next_owner
      where id = target_unit_id and created_by = v_uid;
    end if;
  end if;

  delete from public.program_rsvps r
  using public.programs p
  where r.program_id = p.id
    and p.unit_id = target_unit_id
    and r.user_id = v_uid;

  delete from public.unit_members where id = v_mem.id;

  if v_mem.role = 'admin' and v_other_admins = 0 and v_other_members = 0 then
    delete from public.units where id = target_unit_id;
  end if;
end;
$$;

create or replace function public.remove_unit_member(
  target_unit_id uuid,
  target_member_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_target record;
begin
  if v_uid is null or not public.is_unit_admin(target_unit_id, v_uid) then
    raise exception 'Only Unit Admins can remove members';
  end if;

  select * into v_target
  from public.unit_members
  where id = target_member_id and unit_id = target_unit_id;

  if v_target.id is null then
    raise exception 'Member not found in this unit';
  end if;

  if v_target.user_id = v_uid then
    raise exception 'Use Leave Unit to leave your own membership';
  end if;

  update public.units
  set created_by = v_uid
  where id = target_unit_id and created_by = v_target.user_id;

  delete from public.program_rsvps r
  using public.programs p
  where r.program_id = p.id
    and p.unit_id = target_unit_id
    and r.user_id = v_target.user_id;

  delete from public.unit_members where id = v_target.id;
end;
$$;
